// Auth routes for HireIQ

import { Hono } from 'hono';
import type { Bindings, Variables } from '../types/index';
import { hashPassword, verifyPassword, createSession, clearSessionCookie, setSessionCookie } from '../lib/auth';
import { generateId } from '../lib/db';

const auth = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// POST /api/auth/login
auth.post('/login', async (c) => {
  try {
    const { email, password, subdomain } = await c.req.json() as {
      email: string;
      password: string;
      subdomain?: string;
    };

    if (!email || !password) {
      return c.json({ success: false, error: 'Email and password required' }, 400);
    }

    // Find tenant + user
    let query = `
      SELECT u.*, t.name as tenant_name, t.subdomain, t.plan, t.logo_url, t.primary_color
      FROM users u
      JOIN tenants t ON u.tenant_id = t.id
      WHERE u.email = ?
    `;
    const params: string[] = [email.toLowerCase()];

    if (subdomain) {
      query += ' AND t.subdomain = ?';
      params.push(subdomain);
    }

    const user = await c.env.DB.prepare(query).bind(...params).first() as Record<string, unknown> | null;

    if (!user) {
      return c.json({ success: false, error: 'Invalid credentials' }, 401);
    }

    // For demo: accept any password or check hash
    let valid = false;
    if (user.password_hash) {
      valid = await verifyPassword(password, user.password_hash as string);
    } else {
      // Demo mode: any password works
      valid = password.length >= 4;
    }

    if (!valid) {
      return c.json({ success: false, error: 'Invalid credentials' }, 401);
    }

    const token = await createSession(c.env.DB, user.id as string);

    const responseData = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenant_id: user.tenant_id,
        tenant_name: user.tenant_name,
        subdomain: user.subdomain,
      },
      token,
    };

    const response = c.json({ success: true, data: responseData });
    // Set cookie
    (response as Response).headers?.append('Set-Cookie', setSessionCookie(token));
    return response;
  } catch (e) {
    return c.json({ success: false, error: 'Login failed' }, 500);
  }
});

// POST /api/auth/register  
auth.post('/register', async (c) => {
  try {
    const { name, email, password, company_name, subdomain } = await c.req.json() as {
      name: string;
      email: string;
      password: string;
      company_name: string;
      subdomain: string;
    };

    if (!name || !email || !password || !company_name || !subdomain) {
      return c.json({ success: false, error: 'All fields required' }, 400);
    }

    // Check subdomain availability
    const existing = await c.env.DB.prepare(
      'SELECT id FROM tenants WHERE subdomain = ?'
    ).bind(subdomain.toLowerCase()).first();

    if (existing) {
      return c.json({ success: false, error: 'Subdomain already taken' }, 409);
    }

    const tenantId = generateId('tenant');
    const userId = generateId('user');
    const passwordHash = await hashPassword(password);

    // Create tenant
    await c.env.DB.prepare(`
      INSERT INTO tenants (id, name, subdomain, plan, billing_email, created_at)
      VALUES (?, ?, ?, 'starter', ?, CURRENT_TIMESTAMP)
    `).bind(tenantId, company_name, subdomain.toLowerCase(), email.toLowerCase()).run();

    // Create admin user
    await c.env.DB.prepare(`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, created_at)
      VALUES (?, ?, ?, ?, 'admin', ?, CURRENT_TIMESTAMP)
    `).bind(userId, tenantId, email.toLowerCase(), name, passwordHash).run();

    // Create default pipeline stages
    const stages = [
      { name: 'Applied', order: 1, color: '#6a5fc1' },
      { name: 'Screening', order: 2, color: '#79628c' },
      { name: 'Shortlisted', order: 3, color: '#422082' },
      { name: 'Interview', order: 4, color: '#c2ef4e' },
      { name: 'Offer', order: 5, color: '#22c55e' },
      { name: 'Hired', order: 6, color: '#16a34a' },
    ];

    for (const stage of stages) {
      await c.env.DB.prepare(`
        INSERT INTO pipeline_stages (id, tenant_id, name, order_position, color, is_default)
        VALUES (?, ?, ?, ?, ?, 1)
      `).bind(generateId('stage'), tenantId, stage.name, stage.order, stage.color).run();
    }

    const token = await createSession(c.env.DB, userId);

    return c.json({
      success: true,
      data: {
        user: { id: userId, email, name, role: 'admin', tenant_id: tenantId },
        tenant: { id: tenantId, name: company_name, subdomain: subdomain.toLowerCase() },
        token,
      }
    }, 201);
  } catch (e) {
    console.error('Register error:', e);
    return c.json({ success: false, error: 'Registration failed' }, 500);
  }
});

// POST /api/auth/logout
auth.post('/logout', async (c) => {
  const cookieHeader = c.req.header('Cookie') || '';
  const token = cookieHeader.match(/hireiq_session=([^;]+)/)?.[1];
  
  if (token) {
    await c.env.DB.prepare(
      'UPDATE users SET session_token = NULL WHERE session_token = ?'
    ).bind(token).run();
  }

  const res = c.json({ success: true, message: 'Logged out' });
  (res as Response).headers?.append('Set-Cookie', clearSessionCookie());
  return res;
});

// GET /api/auth/me
auth.get('/me', async (c) => {
  const cookieHeader = c.req.header('Cookie') || '';
  const authHeader = c.req.header('Authorization') || '';
  const token = authHeader.replace('Bearer ', '') || cookieHeader.match(/hireiq_session=([^;]+)/)?.[1];

  if (!token) return c.json({ success: false, error: 'Not authenticated' }, 401);

  const result = await c.env.DB.prepare(`
    SELECT u.*, t.name as tenant_name, t.subdomain, t.plan, t.logo_url
    FROM users u JOIN tenants t ON u.tenant_id = t.id
    WHERE u.session_token = ?
  `).bind(token).first() as Record<string, unknown> | null;

  if (!result) return c.json({ success: false, error: 'Not authenticated' }, 401);

  return c.json({
    success: true,
    data: {
      id: result.id,
      email: result.email,
      name: result.name,
      role: result.role,
      tenant_id: result.tenant_id,
      tenant_name: result.tenant_name,
      subdomain: result.subdomain,
      plan: result.plan,
      avatar_url: result.avatar_url,
    }
  });
});

export default auth;
