// Jobs routes for HireIQ

import { Hono } from 'hono';
import type { Bindings, Variables, Job } from '../types/index';
import { authMiddleware } from '../middleware/auth';
import { generateId, logActivity, paginate, buildPaginationResponse } from '../lib/db';

const jobs = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// GET /api/jobs - List jobs for tenant
jobs.get('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const { page = '1', limit = '20', status } = c.req.query();
  const { limit: lim, offset } = paginate(parseInt(page), parseInt(limit));

  let query = 'SELECT * FROM jobs WHERE tenant_id = ?';
  const params: unknown[] = [tenantId];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  const countResult = await c.env.DB.prepare(
    query.replace('SELECT *', 'SELECT COUNT(*) as total')
  ).bind(...params).first() as { total: number };

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(lim, offset);

  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({
    success: true,
    data: result.results,
    pagination: buildPaginationResponse(countResult?.total || 0, parseInt(page), lim)
  });
});

// GET /api/jobs/:id - Get single job
jobs.get('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  const job = await c.env.DB.prepare(
    'SELECT * FROM jobs WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first();

  if (!job) return c.json({ success: false, error: 'Job not found' }, 404);

  return c.json({ success: true, data: job });
});

// POST /api/jobs - Create job
jobs.post('/', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const body = await c.req.json() as Partial<Job>;

  if (!body.title) {
    return c.json({ success: false, error: 'Title is required' }, 400);
  }

  const id = generateId('job');

  await c.env.DB.prepare(`
    INSERT INTO jobs (id, tenant_id, title, description, requirements, department, location, job_type, salary_min, salary_max, salary_currency, status, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).bind(
    id, tenantId, body.title, body.description || null,
    body.requirements || null, body.department || null,
    body.location || null, body.job_type || 'full_time',
    body.salary_min || null, body.salary_max || null,
    body.salary_currency || 'USD',
    body.status || 'draft', user.id
  ).run();

  const job = await c.env.DB.prepare('SELECT * FROM jobs WHERE id = ?').bind(id).first();

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    user_id: user.id,
    action: 'job_created',
    note: `Created job: ${body.title}`
  });

  return c.json({ success: true, data: job }, 201);
});

// PUT /api/jobs/:id - Update job
jobs.put('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json() as Partial<Job>;

  const existing = await c.env.DB.prepare(
    'SELECT id FROM jobs WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first();

  if (!existing) return c.json({ success: false, error: 'Job not found' }, 404);

  await c.env.DB.prepare(`
    UPDATE jobs SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      requirements = COALESCE(?, requirements),
      department = COALESCE(?, department),
      location = COALESCE(?, location),
      job_type = COALESCE(?, job_type),
      salary_min = COALESCE(?, salary_min),
      salary_max = COALESCE(?, salary_max),
      status = COALESCE(?, status),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND tenant_id = ?
  `).bind(
    body.title || null, body.description || null, body.requirements || null,
    body.department || null, body.location || null, body.job_type || null,
    body.salary_min || null, body.salary_max || null, body.status || null,
    id, tenantId
  ).run();

  await logActivity(c.env.DB, {
    tenant_id: tenantId,
    user_id: user.id,
    action: 'job_updated',
    note: `Updated job: ${body.title || id}`
  });

  const job = await c.env.DB.prepare('SELECT * FROM jobs WHERE id = ?').bind(id).first();
  return c.json({ success: true, data: job });
});

// DELETE /api/jobs/:id
jobs.delete('/:id', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  await c.env.DB.prepare(
    'DELETE FROM jobs WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).run();

  return c.json({ success: true, message: 'Job deleted' });
});

// POST /api/jobs/:id/duplicate
jobs.post('/:id/duplicate', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const id = c.req.param('id');

  const original = await c.env.DB.prepare(
    'SELECT * FROM jobs WHERE id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first() as Job | null;

  if (!original) return c.json({ success: false, error: 'Job not found' }, 404);

  const newId = generateId('job');

  await c.env.DB.prepare(`
    INSERT INTO jobs (id, tenant_id, title, description, requirements, department, location, job_type, salary_min, salary_max, salary_currency, status, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).bind(
    newId, tenantId, `${original.title} (Copy)`,
    original.description, original.requirements,
    original.department, original.location, original.job_type,
    original.salary_min, original.salary_max, original.salary_currency,
    user.id
  ).run();

  const job = await c.env.DB.prepare('SELECT * FROM jobs WHERE id = ?').bind(newId).first();
  return c.json({ success: true, data: job }, 201);
});

// GET /api/jobs/:id/stats
jobs.get('/:id/stats', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const id = c.req.param('id');

  const stageStats = await c.env.DB.prepare(`
    SELECT stage, COUNT(*) as count, AVG(match_score) as avg_score
    FROM applications
    WHERE job_id = ? AND tenant_id = ?
    GROUP BY stage
  `).bind(id, tenantId).all();

  const total = await c.env.DB.prepare(
    'SELECT COUNT(*) as total FROM applications WHERE job_id = ? AND tenant_id = ?'
  ).bind(id, tenantId).first() as { total: number };

  return c.json({
    success: true,
    data: {
      stage_breakdown: stageStats.results,
      total_applications: total?.total || 0,
    }
  });
});

// Public route: GET /api/public/jobs?subdomain=xxx
jobs.get('/public/list', async (c) => {
  const subdomain = c.req.query('subdomain');
  if (!subdomain) return c.json({ success: false, error: 'Subdomain required' }, 400);

  const tenant = await c.env.DB.prepare(
    'SELECT * FROM tenants WHERE subdomain = ?'
  ).bind(subdomain).first() as { id: string; name: string; subdomain: string; logo_url: string } | null;

  if (!tenant) return c.json({ success: false, error: 'Company not found' }, 404);

  const jobsList = await c.env.DB.prepare(
    'SELECT id, title, description, department, location, job_type, salary_min, salary_max, created_at FROM jobs WHERE tenant_id = ? AND status = ? ORDER BY created_at DESC'
  ).bind(tenant.id, 'published').all();

  return c.json({
    success: true,
    data: {
      company: { name: tenant.name, subdomain: tenant.subdomain, logo_url: tenant.logo_url },
      jobs: jobsList.results
    }
  });
});

export default jobs;
