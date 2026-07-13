// Interviews routes for HireIQ

import { Hono } from 'hono';
import type { Bindings, Variables } from '../types/index';
import { authMiddleware } from '../middleware/auth';
import { generateId, logActivity } from '../lib/db';

const interviews = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// GET /api/interviews - List interviews for tenant
interviews.get('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const { interviewer_id, status, application_id } = c.req.query();

  let query = `
    SELECT i.*, u.name as interviewer_name, u.email as interviewer_email,
           a.stage, c.name as candidate_name, c.email as candidate_email,
           j.title as job_title
    FROM interviews i
    JOIN users u ON i.interviewer_id = u.id
    JOIN applications a ON i.application_id = a.id
    JOIN candidates c ON a.candidate_id = c.id
    JOIN jobs j ON a.job_id = j.id
    WHERE i.tenant_id = ?
  `;
  const params: unknown[] = [tenantId];

  if (interviewer_id) { query += ' AND i.interviewer_id = ?'; params.push(interviewer_id); }
  if (status) { query += ' AND i.status = ?'; params.push(status); }
  if (application_id) { query += ' AND i.application_id = ?'; params.push(application_id); }

  query += ' ORDER BY i.scheduled_at ASC';

  const result = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ success: true, data: result.results });
});

// POST /api/interviews - Schedule interview
interviews.post('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const body = await c.req.json() as {
    application_id: string;
    interviewer_id: string;
    scheduled_at: string;
    duration_minutes?: number;
    type: string;
    meeting_link?: string;
    location?: string;
    notes?: string;
  };

  if (!body.application_id || !body.interviewer_id || !body.scheduled_at || !body.type) {
    return c.json({ success: false, error: 'Missing required fields' }, 400);
  }

  const app = await c.env.DB.prepare(
    'SELECT * FROM applications WHERE id = ? AND tenant_id = ?'
  ).bind(body.application_id, tenantId).first();

  if (!app) return c.json({ success: false, error: 'Application not found' }, 404);

  const id = generateId('int');

  await c.env.DB.prepare(`
    INSERT INTO interviews (id, application_id, tenant_id, interviewer_id, scheduled_at, duration_minutes, type, status, meeting_link, location, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).bind(
    id, body.application_id, tenantId, body.interviewer_id,
    body.scheduled_at, body.duration_minutes || 60,
    body.type, body.meeting_link || null,
    body.location || null, body.notes || null
  ).run();

  // Move application to interview stage
  await c.env.DB.prepare(
    'UPDATE applications SET stage = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND stage IN (?, ?, ?)'
  ).bind('interview', body.application_id, 'applied', 'screening', 'shortlisted').run();

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    application_id: body.application_id,
    user_id: user.id,
    action: 'interview_scheduled',
    note: `${body.type.replace('_', ' ')} interview scheduled for ${new Date(body.scheduled_at).toLocaleDateString()}`,
  });

  const interview = await c.env.DB.prepare(`
    SELECT i.*, u.name as interviewer_name FROM interviews i
    JOIN users u ON i.interviewer_id = u.id
    WHERE i.id = ?
  `).bind(id).first();

  return c.json({ success: true, data: interview }, 201);
});

// PUT /api/interviews/:id - Update interview
interviews.put('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');
  const body = await c.req.json() as Record<string, unknown>;

  await c.env.DB.prepare(`
    UPDATE interviews SET
      scheduled_at = COALESCE(?, scheduled_at),
      type = COALESCE(?, type),
      status = COALESCE(?, status),
      meeting_link = COALESCE(?, meeting_link),
      notes = COALESCE(?, notes),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND tenant_id = ?
  `).bind(
    body.scheduled_at || null, body.type || null, body.status || null,
    body.meeting_link || null, body.notes || null,
    id, tenantId
  ).run();

  return c.json({ success: true });
});

// POST /api/interviews/:id/feedback - Submit feedback
interviews.post('/:id/feedback', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json() as {
    rating: number;
    recommendation?: string;
    technical_skills?: number;
    communication?: number;
    culture_fit?: number;
    notes?: string;
  };

  const fbId = generateId('fb');
  const interview = await c.env.DB.prepare(
    'SELECT * FROM interviews WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first() as Record<string, unknown> | null;

  if (!interview) return c.json({ success: false, error: 'Interview not found' }, 404);

  await c.env.DB.prepare(`
    INSERT INTO interview_feedback (id, interview_id, interviewer_id, tenant_id, rating, recommendation, technical_skills, communication, culture_fit, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    fbId, id, user.id, tenantId,
    body.rating, body.recommendation || null,
    body.technical_skills || null, body.communication || null,
    body.culture_fit || null, body.notes || null
  ).run();

  // Mark interview as completed
  await c.env.DB.prepare(
    'UPDATE interviews SET status = ? WHERE id = ?'
  ).bind('completed', id).run();

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    application_id: interview.application_id as string,
    user_id: user.id,
    action: 'feedback_submitted',
    note: `Interview feedback submitted: ${body.rating}/5`,
  });

  return c.json({ success: true, data: { id: fbId } }, 201);
});

// GET /api/interviews/:id/feedback
interviews.get('/:id/feedback', authMiddleware, async (c) => {
  const id = c.req.param('id');

  const feedback = await c.env.DB.prepare(`
    SELECT f.*, u.name as interviewer_name FROM interview_feedback f
    JOIN users u ON f.interviewer_id = u.id
    WHERE f.interview_id = ?
  `).bind(id).all();

  return c.json({ success: true, data: feedback.results });
});

export default interviews;
