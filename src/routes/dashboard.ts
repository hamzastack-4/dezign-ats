// Dashboard & Analytics routes for HireIQ

import { Hono } from 'hono';
import type { Bindings, Variables } from '../types/index';
import { authMiddleware } from '../middleware/auth';

const dashboard = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// GET /api/dashboard/stats
dashboard.get('/stats', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');

  const [
    jobStats, appStats, interviewStats, hiredStats, scoreStats
  ] = await Promise.all([
    c.env.DB.prepare(`
      SELECT 
        COUNT(*) as total_jobs,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as active_jobs,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_jobs
      FROM jobs WHERE tenant_id = ?
    `).bind(tenantId).first(),

    c.env.DB.prepare(`
      SELECT 
        COUNT(*) as total_applications,
        SUM(CASE WHEN date(applied_at) >= date('now', '-7 days') THEN 1 ELSE 0 END) as this_week
      FROM applications WHERE tenant_id = ?
    `).bind(tenantId).first(),

    c.env.DB.prepare(`
      SELECT COUNT(*) as total FROM interviews WHERE tenant_id = ? AND status = 'scheduled'
    `).bind(tenantId).first(),

    c.env.DB.prepare(`
      SELECT COUNT(*) as total FROM applications 
      WHERE tenant_id = ? AND stage = 'hired' 
      AND date(updated_at) >= date('now', '-30 days')
    `).bind(tenantId).first(),

    c.env.DB.prepare(`
      SELECT AVG(match_score) as avg_score FROM applications 
      WHERE tenant_id = ? AND match_score > 0
    `).bind(tenantId).first(),
  ]);

  return c.json({
    success: true,
    data: {
      total_jobs: (jobStats as Record<string, number>)?.total_jobs || 0,
      active_jobs: (jobStats as Record<string, number>)?.active_jobs || 0,
      closed_jobs: (jobStats as Record<string, number>)?.closed_jobs || 0,
      total_applications: (appStats as Record<string, number>)?.total_applications || 0,
      applications_this_week: (appStats as Record<string, number>)?.this_week || 0,
      interviews_scheduled: (interviewStats as Record<string, number>)?.total || 0,
      hired_this_month: (hiredStats as Record<string, number>)?.total || 0,
      avg_match_score: Math.round((scoreStats as Record<string, number>)?.avg_score || 0),
    }
  });
});

// GET /api/dashboard/funnel
dashboard.get('/funnel', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const { job_id } = c.req.query();

  let query = `
    SELECT stage, COUNT(*) as count, AVG(match_score) as avg_score
    FROM applications WHERE tenant_id = ?
  `;
  const params: unknown[] = [tenantId];

  if (job_id) { query += ' AND job_id = ?'; params.push(job_id); }
  query += ' GROUP BY stage ORDER BY CASE stage WHEN \'applied\' THEN 1 WHEN \'screening\' THEN 2 WHEN \'shortlisted\' THEN 3 WHEN \'interview\' THEN 4 WHEN \'offer\' THEN 5 WHEN \'hired\' THEN 6 WHEN \'rejected\' THEN 7 END';

  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({ success: true, data: result.results });
});

// GET /api/dashboard/recent-activity
dashboard.get('/recent-activity', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');

  const activity = await c.env.DB.prepare(`
    SELECT al.*, u.name as user_name, c.name as candidate_name, j.title as job_title
    FROM activity_log al
    LEFT JOIN users u ON al.user_id = u.id
    LEFT JOIN applications a ON al.application_id = a.id
    LEFT JOIN candidates c ON a.candidate_id = c.id
    LEFT JOIN jobs j ON a.job_id = j.id
    WHERE al.tenant_id = ?
    ORDER BY al.created_at DESC
    LIMIT 20
  `).bind(tenantId).all();

  return c.json({ success: true, data: activity.results });
});

// GET /api/dashboard/top-jobs
dashboard.get('/top-jobs', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');

  const jobs = await c.env.DB.prepare(`
    SELECT j.id, j.title, j.department, j.status,
           COUNT(a.id) as application_count,
           AVG(a.match_score) as avg_score,
           MAX(a.applied_at) as latest_application
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.tenant_id = ?
    GROUP BY j.id
    ORDER BY application_count DESC
    LIMIT 5
  `).bind(tenantId).all();

  return c.json({ success: true, data: jobs.results });
});

// GET /api/dashboard/team
dashboard.get('/team', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');

  const team = await c.env.DB.prepare(
    'SELECT id, name, email, role, avatar_url, last_login, created_at FROM users WHERE tenant_id = ? ORDER BY created_at ASC'
  ).bind(tenantId).all();

  return c.json({ success: true, data: team.results });
});

// POST /api/dashboard/team - Invite team member
dashboard.post('/team', authMiddleware, async (c) => {
  const tenantId = c.get('tenantId');
  const user = c.get('user');
  const { name, email, role } = await c.req.json() as { name: string; email: string; role: string };

  if (user.role !== 'admin' && user.role !== 'hr_manager') {
    return c.json({ success: false, error: 'Insufficient permissions' }, 403);
  }

  const existing = await c.env.DB.prepare(
    'SELECT id FROM users WHERE email = ? AND tenant_id = ?'
  ).bind(email.toLowerCase(), tenantId).first();

  if (existing) return c.json({ success: false, error: 'User already exists' }, 409);

  const { generateId } = await import('../lib/db');
  const id = generateId('user');

  await c.env.DB.prepare(`
    INSERT INTO users (id, tenant_id, email, name, role, created_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).bind(id, tenantId, email.toLowerCase(), name, role || 'interviewer').run();

  return c.json({ success: true, data: { id, name, email, role } }, 201);
});

export default dashboard;
