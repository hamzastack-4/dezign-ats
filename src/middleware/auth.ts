// Auth middleware for HireIQ

import { createMiddleware } from 'hono/factory';
import type { Bindings, Variables } from '../types/index';
import { validateSession, getTokenFromRequest } from '../lib/auth';

export const authMiddleware = createMiddleware<{ Bindings: Bindings; Variables: Variables }>(
  async (c, next) => {
    const token = getTokenFromRequest(c.req.raw);
    
    if (!token) {
      return c.json({ success: false, error: 'Authentication required' }, 401);
    }

    const session = await validateSession(c.env.DB, token);
    
    if (!session) {
      return c.json({ success: false, error: 'Invalid or expired session' }, 401);
    }

    c.set('user', session.user);
    c.set('tenant', session.tenant);
    c.set('tenantId', session.tenant.id);
    
    await next();
  }
);

export const optionalAuthMiddleware = createMiddleware<{ Bindings: Bindings; Variables: Variables }>(
  async (c, next) => {
    const token = getTokenFromRequest(c.req.raw);
    
    if (token) {
      const session = await validateSession(c.env.DB, token);
      if (session) {
        c.set('user', session.user);
        c.set('tenant', session.tenant);
        c.set('tenantId', session.tenant.id);
      }
    }
    
    await next();
  }
);

export function requireRole(...roles: string[]) {
  return createMiddleware<{ Bindings: Bindings; Variables: Variables }>(
    async (c, next) => {
      const user = c.get('user');
      if (!user || !roles.includes(user.role)) {
        return c.json({ success: false, error: 'Insufficient permissions' }, 403);
      }
      await next();
    }
  );
}
