// Candidates routes for HireIQ (including public apply endpoint)

import { Hono } from 'hono';
import type { Bindings, Variables } from '../types/index';
import { authMiddleware } from '../middleware/auth';
import { generateId, logActivity } from '../lib/db';
import { parseResume, matchCandidateToJob } from '../lib/ai';

const candidates = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Public: POST /api/candidates/apply - Submit application (public form)
candidates.post('/apply', async (c) => {
  try {
    const body = await c.req.json() as {
      job_id: string;
      name: string;
      email: string;
      phone?: string;
      location?: string;
      linkedin_url?: string;
      resume_text?: string;
      resume_url?: string;
      resume_filename?: string;
      cover_letter?: string;
      source?: string;
    };

    if (!body.job_id || !body.name || !body.email) {
      return c.json({ success: false, error: 'Job ID, name, and email are required' }, 400);
    }

    // Get job and tenant
    const job = await c.env.DB.prepare(
      'SELECT * FROM jobs WHERE id = ? AND status = ?'
    ).bind(body.job_id, 'published').first() as Record<string, unknown> | null;

    if (!job) return c.json({ success: false, error: 'Job not found or not accepting applications' }, 404);

    const tenantId = job.tenant_id as string;

    // Find or create candidate
    let candidate = await c.env.DB.prepare(
      'SELECT * FROM candidates WHERE email = ? AND tenant_id = ?'
    ).bind(body.email.toLowerCase(), tenantId).first() as Record<string, unknown> | null;

    let candidateId: string;

    if (!candidate) {
      candidateId = generateId('cand');
      await c.env.DB.prepare(`
        INSERT INTO candidates (id, tenant_id, name, email, phone, location, linkedin_url, resume_url, resume_filename, source, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `).bind(
        candidateId, tenantId, body.name, body.email.toLowerCase(),
        body.phone || null, body.location || null, body.linkedin_url || null,
        body.resume_url || null, body.resume_filename || null,
        body.source || 'direct'
      ).run();
    } else {
      candidateId = candidate.id as string;
      // Update info if provided
      await c.env.DB.prepare(`
        UPDATE candidates SET name = ?, phone = COALESCE(?, phone), 
        location = COALESCE(?, location), updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(body.name, body.phone || null, body.location || null, candidateId).run();
    }

    // Check for existing application
    const existing = await c.env.DB.prepare(
      'SELECT id FROM applications WHERE job_id = ? AND candidate_id = ?'
    ).bind(body.job_id, candidateId).first();

    if (existing) {
      return c.json({ success: false, error: 'You have already applied for this position' }, 409);
    }

    // Create application
    const appId = generateId('app');
    await c.env.DB.prepare(`
      INSERT INTO applications (id, job_id, candidate_id, tenant_id, stage, match_score, cover_letter, ai_parsed, applied_at, updated_at)
      VALUES (?, ?, ?, ?, 'applied', 0, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).bind(appId, body.job_id, candidateId, tenantId, body.cover_letter || null).run();

    // Update job application count
    await c.env.DB.prepare(
      'UPDATE jobs SET applications_count = applications_count + 1 WHERE id = ?'
    ).bind(body.job_id).run();

    await logActivity(c.env.DB, {
      tenant_id: tenantId,
      application_id: appId,
      action: 'application_submitted',
      note: `${body.name} applied via ${body.source || 'careers page'}`
    });

    // Run AI parsing if resume text provided and API key available
    if (body.resume_text && c.env.OPENAI_API_KEY) {
      // Fire and forget - don't await
      (async () => {
        try {
          const parsed = await parseResume(c.env.OPENAI_API_KEY, body.resume_text!);
          await c.env.DB.prepare(
            'UPDATE candidates SET parsed_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
          ).bind(JSON.stringify(parsed), candidateId).run();

          const job2 = await c.env.DB.prepare('SELECT * FROM jobs WHERE id = ?').bind(body.job_id).first() as Record<string, unknown>;
          const match = await matchCandidateToJob(
            c.env.OPENAI_API_KEY, parsed,
            job2.title as string, job2.description as string || '', job2.requirements as string || ''
          );

          await c.env.DB.prepare(`
            UPDATE applications SET match_score = ?, ai_summary = ?, ai_strengths = ?, ai_gaps = ?, ai_parsed = 1
            WHERE id = ?
          `).bind(match.score, match.summary, JSON.stringify(match.strengths), JSON.stringify(match.gaps), appId).run();
        } catch (e) {
          console.error('Background AI processing error:', e);
        }
      })();
    }

    return c.json({
      success: true,
      data: {
        application_id: appId,
        message: 'Application submitted successfully! We will be in touch.',
        tracking_id: appId,
      }
    }, 201);

  } catch (e) {
    console.error('Apply error:', e);
    return c.json({ success: false, error: 'Failed to submit application' }, 500);
  }
});

// GET /api/candidates - List candidates
candidates.get('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const { search } = c.req.query();

  let query = 'SELECT * FROM candidates WHERE tenant_id = ?';
  const params: unknown[] = [tenantId];

  if (search) {
    query += ' AND (name LIKE ? OR email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY created_at DESC LIMIT 100';
  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({ success: true, data: result.results });
});

// GET /api/candidates/:id
candidates.get('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  const candidate = await c.env.DB.prepare(
    'SELECT * FROM candidates WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first() as Record<string, unknown> | null;

  if (!candidate) return c.json({ success: false, error: 'Candidate not found' }, 404);

  let parsedData = null;
  try { parsedData = JSON.parse(candidate.parsed_data as string); } catch {}

  // Get all applications for this candidate
  const apps = await c.env.DB.prepare(`
    SELECT a.*, j.title as job_title FROM applications a
    JOIN jobs j ON a.job_id = j.id
    WHERE a.candidate_id = ? AND a.tenant_id = ?
    ORDER BY a.applied_at DESC
  `).bind(id, tenantId).all();

  return c.json({
    success: true,
    data: { ...candidate, parsed_data: parsedData, applications: apps.results }
  });
});

// POST /api/candidates/:id/parse - Parse resume with AI
candidates.post('/:id/parse', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');
  const { resume_text } = await c.req.json() as { resume_text: string };

  if (!c.env.OPENAI_API_KEY) {
    return c.json({ success: false, error: 'OpenAI API key not configured' }, 503);
  }

  const candidate = await c.env.DB.prepare(
    'SELECT * FROM candidates WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first();

  if (!candidate) return c.json({ success: false, error: 'Candidate not found' }, 404);

  const parsed = await parseResume(c.env.OPENAI_API_KEY, resume_text);

  await c.env.DB.prepare(
    'UPDATE candidates SET parsed_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).bind(JSON.stringify(parsed), id).run();

  return c.json({ success: true, data: parsed });
});

export default candidates;
