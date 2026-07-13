// Database utility functions for HireIQ

export function generateId(prefix: string = 'id'): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}${random}`;
}

export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

export async function logActivity(
  db: D1Database,
  params: {
    tenant_id: string;
    application_id?: string;
    user_id?: string;
    action: string;
    note?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const id = generateId('act');
  await db.prepare(`
    INSERT INTO activity_log (id, application_id, tenant_id, user_id, action, note, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).bind(
    id,
    params.application_id || null,
    params.tenant_id,
    params.user_id || null,
    params.action,
    params.note || null,
    params.metadata ? JSON.stringify(params.metadata) : null
  ).run();
}

export function paginate(page: number = 1, limit: number = 20) {
  const offset = (page - 1) * limit;
  return { limit, offset };
}

export function buildPaginationResponse(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit)
  };
}
