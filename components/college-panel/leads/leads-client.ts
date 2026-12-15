/** Browser helpers for the lead marketplace through the panel proxy (/api/college-panel/*). College = session (+ owned id). */
export class LeadApiError extends Error {
  constructor(public status: number, public code: string | null, message: string, public body: Record<string, unknown> = {}) {
    super(message);
    this.name = 'LeadApiError';
  }
}

export async function leadsApi<T = unknown>(path: string, init: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown } = {}): Promise<T> {
  const method = init.method || 'GET';
  const response = await fetch(`/api/college-panel/${path}`, {
    method,
    cache: 'no-store',
    headers: method === 'GET' ? undefined : { 'content-type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(init.body ?? {})
  });
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (response.status === 401 && json.code !== 'GATEWAY_AUTH_FAILED') {
    window.location.href = '/college/login';
    throw new LeadApiError(401, 'unauthenticated', 'Please sign in again.');
  }
  if (!response.ok) throw new LeadApiError(response.status, (json.code as string) || null, (json.error as string) || `Request failed (${response.status})`, json);
  return json as T;
}

export const leadsBase = (instituteId: number) => `institutes/${instituteId}/leads`;

export function qs(params: Record<string, string | number | null | undefined>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== '' && v !== 'all') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
}
