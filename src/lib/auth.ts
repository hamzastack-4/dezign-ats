// Authentication utilities for HireIQ

import type { User, Tenant, Bindings } from '../types/index';

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'hireiq_salt_2024');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const computed = await hashPassword(password);
  return computed === hash;
}

export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function createSession(
  db: D1Database,
  userId: string
): Promise<string> {
  const token = generateSessionToken();
  await db.prepare(
    'UPDATE users SET session_token = ?, last_login = CURRENT_TIMESTAMP WHERE id = ?'
  ).bind(token, userId).run();
  return token;
}

export async function validateSession(
  db: D1Database,
  token: string
): Promise<{ user: User; tenant: Tenant } | null> {
  if (!token) return null;
  
  const result = await db.prepare(`
    SELECT u.*, t.id as t_id, t.name as t_name, t.subdomain, t.plan, t.logo_url, t.primary_color
    FROM users u
    JOIN tenants t ON u.tenant_id = t.id
    WHERE u.session_token = ?
  `).bind(token).first() as Record<string, unknown> | null;

  if (!result) return null;

  const user: User = {
    id: result.id as string,
    tenant_id: result.tenant_id as string,
    email: result.email as string,
    name: result.name as string,
    role: result.role as User['role'],
    avatar_url: result.avatar_url as string | undefined,
    last_login: result.last_login as string | undefined,
    created_at: result.created_at as string,
  };

  const tenant: Tenant = {
    id: result.t_id as string,
    name: result.t_name as string,
    subdomain: result.subdomain as string,
    plan: result.plan as Tenant['plan'],
    logo_url: result.logo_url as string | undefined,
    primary_color: result.primary_color as string | undefined,
    created_at: result.created_at as string,
  };

  return { user, tenant };
}

export function getTokenFromRequest(req: Request): string | null {
  // Check Authorization header
  const authHeader = req.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  // Check cookie
  const cookieHeader = req.headers.get('Cookie');
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').reduce((acc, c) => {
      const [k, v] = c.trim().split('=');
      acc[k] = v;
      return acc;
    }, {} as Record<string, string>);
    return cookies['hireiq_session'] || null;
  }
  return null;
}

export function setSessionCookie(token: string): string {
  return `hireiq_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`;
}

export function clearSessionCookie(): string {
  return `hireiq_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
