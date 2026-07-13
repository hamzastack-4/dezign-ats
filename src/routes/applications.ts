// Applications routes for HireIQ

import { Hono } from 'hono';
import type { Bindings, Variables, Application } from '../types/index';
import { authMiddleware } from '../middleware/auth';
import { generateId, logActivity, paginate, buildPaginationResponse } from '../lib/db';
import { matchCandidateToJob } from '../lib/ai';

const applications = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// GET /api/applications - List applications (with filters)
applications.get('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const { job_id, stage, page = '1', limit = '50', sort = 'match_score', order = 'desc' } = c.req.query();

  // Build WHERE conditions separately
  const conditions: string[] = ['a.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (job_id) { conditions.push('a.job_id = ?'); params.push(job_id); }
  if (stage) { conditions.push('a.stage = ?'); params.push(stage); }

  const whereClause = conditions.join(' AND ');

  // Count query
  const countQuery = `SELECT COUNT(*) as total FROM applications a JOIN candidates c ON a.candidate_id = c.id JOIN jobs j ON a.job_id = j.id WHERE ${whereClause}`;
  const countResult = await c.env.DB.prepare(countQuery).bind(...params).first() as { total: number };

  const safeSort = ['match_score', 'applied_at', 'updated_at'].includes(sort) ? `a.${sort}` : 'a.match_score';
  const safeOrder = order === 'asc' ? 'ASC' : 'DESC';
  const { limit: lim, offset } = paginate(parseInt(page), parseInt(limit));

  const query = `
    SELECT a.*, c.name as candidate_name, c.email as candidate_email, 
           c.phone as candidate_phone, c.location as candidate_location,
           c.parsed_data, c.resume_url, c.source,
           j.title as job_title
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    JOIN jobs j ON a.job_id = j.id
    WHERE ${whereClause}
    ORDER BY ${safeSort} ${safeOrder}
    LIMIT ? OFFSET ?
  `;
  params.push(lim, offset);

  const result = await c.env.DB.prepare(query).bind(...params).all();

  // Parse nested data
  const applications = result.results.map((row: Record<string, unknown>) => {
    let parsedData = null;
    if (row.parsed_data) {
      try { parsedData = JSON.parse(row.parsed_data as string); } catch {}
    }
    let strengths = [];
    let gaps = [];
    try { strengths = JSON.parse((row.ai_strengths || '[]') as string); } catch { strengths = []; }
    try { gaps = JSON.parse((row.ai_gaps || '[]') as string); } catch { gaps = []; }

    return {
      ...row,
      parsed_data: parsedData,
      ai_strengths: strengths,
      ai_gaps: gaps,
      candidate: {
        id: row.candidate_id,
        name: row.candidate_name,
        email: row.candidate_email,
        phone: row.candidate_phone,
        location: row.candidate_location,
        avatar_url: row.candidate_avatar,
        resume_url: row.resume_url,
        source: row.source,
        parsed_data: parsedData,
      }
    };
  });

  return c.json({
    success: true,
    data: applications,
    pagination: buildPaginationResponse(countResult?.total || 0, parseInt(page), lim)
  });
});

// GET /api/applications/:id
applications.get('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  const app = await c.env.DB.prepare(`
    SELECT a.*, c.name as candidate_name, c.email as candidate_email, 
           c.phone as candidate_phone, c.location as candidate_location,
           c.linkedin_url, c.resume_url, c.resume_filename,
           c.parsed_data, c.source, c.created_at as candidate_created_at,
           j.title as job_title, j.description as job_description,
           j.requirements as job_requirements
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    JOIN jobs j ON a.job_id = j.id
    WHERE a.id = ? AND a.tenant_id = ?
  `).bind(id, tenantId).first() as Record<string, unknown> | null;

  if (!app) return c.json({ success: false, error: 'Application not found' }, 404);

  let parsedData = null;
  try { parsedData = JSON.parse(app.parsed_data as string); } catch {}
  let strengths = [];
  let gaps = [];
  try { strengths = JSON.parse((app.ai_strengths || '[]') as string); } catch { strengths = []; }
  try { gaps = JSON.parse((app.ai_gaps || '[]') as string); } catch { gaps = []; }

  // Get interviews
  const interviews = await c.env.DB.prepare(`
    SELECT i.*, u.name as interviewer_name, u.email as interviewer_email
    FROM interviews i
    JOIN users u ON i.interviewer_id = u.id
    WHERE i.application_id = ?
    ORDER BY i.scheduled_at ASC
  `).bind(id).all();

  // Get activity
  const activity = await c.env.DB.prepare(`
    SELECT al.*, u.name as user_name
    FROM activity_log al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE al.application_id = ?
    ORDER BY al.created_at DESC
    LIMIT 20
  `).bind(id).all();

  return c.json({
    success: true,
    data: {
      ...app,
      parsed_data: parsedData,
      ai_strengths: strengths,
      ai_gaps: gaps,
      interviews: interviews.results,
      activity: activity.results,
    }
  });
});

// POST /api/applications/:id/stage - Move to stage
applications.post('/:id/stage', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const id = c.req.param('id');
  const { stage, note } = await c.req.json() as { stage: string; note?: string };

  const app = await c.env.DB.prepare(
    'SELECT * FROM applications WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first() as Record<string, unknown> | null;

  if (!app) return c.json({ success: false, error: 'Application not found' }, 404);

  const oldStage = app.stage;

  await c.env.DB.prepare(
    'UPDATE applications SET stage = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND tenant_id = ?'
  ).bind(stage, id, tenantId).run();

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    application_id: id,
    user_id: user.id,
    action: 'stage_change',
    note: note || `Moved from ${oldStage} to ${stage}`,
    metadata: { from: oldStage, to: stage }
  });

  return c.json({ success: true, data: { id, stage, old_stage: oldStage } });
});

// POST /api/applications/:id/analyze - Re-run AI analysis
applications.post('/:id/analyze', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  const app = await c.env.DB.prepare(`
    SELECT a.*, c.parsed_data, j.title as job_title, j.description, j.requirements
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    JOIN jobs j ON a.job_id = j.id
    WHERE a.id = ? AND a.tenant_id = ?
  `).bind(id, tenantId).first() as Record<string, unknown> | null;

  if (!app) return c.json({ success: false, error: 'Application not found' }, 404);

  const apiKey = c.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    return c.json({ success: false, error: 'OpenAI API key not configured' }, 503);
  }

  try {
    let parsedData = app.parsed_data;
    if (typeof parsedData === 'string') {
      try { parsedData = JSON.parse(parsedData as string); } catch {}
    }

    const result = await matchCandidateToJob(
      apiKey,
      parsedData as string,
      app.job_title as string,
      app.description as string || '',
      app.requirements as string || ''
    );

    await c.env.DB.prepare(`
      UPDATE applications SET
        match_score = ?, ai_summary = ?, ai_strengths = ?, ai_gaps = ?,
        ai_parsed = 1, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND tenant_id = ?
    `).bind(
      result.score,
      result.summary,
      JSON.stringify(result.strengths),
      JSON.stringify(result.gaps),
      id, tenantId
    ).run();

    return c.json({ success: true, data: result });
  } catch (e) {
    return c.json({ success: false, error: 'AI analysis failed' }, 500);
  }
});

// POST /api/applications/:id/note
applications.post('/:id/note', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const id = c.req.param('id');
  const { note } = await c.req.json() as { note: string };

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    application_id: id,
    user_id: user.id,
    action: 'note_added',
    note,
  });

  return c.json({ success: true });
});

// DELETE /api/applications/:id
applications.delete('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  await c.env.DB.prepare(
    'DELETE FROM applications WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).run();

  return c.json({ success: true, message: 'Application deleted' });
});

export default applications;
