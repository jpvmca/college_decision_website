/**
 * Report a lead submit that failed in the browser (network error, non-2xx, blocked by client validation,
 * 201 without a token) to /api/leads/client-log -> backend lead_submission_logs. Fire-and-forget:
 * never throws and never delays the form. Email/mobile are masked by the backend before storage.
 */
export type LeadFailure = {
  endpoint: 'students/register' | 'students/apply' | 'enquiries';
  outcome: 'client_network_error' | 'client_http_error' | 'client_validation' | 'client_no_token';
  status?: number | null;
  message?: string | null;
  field?: string | null;
  cta?: string | null;
  pageType?: string | null;
  collegeSlug?: string | null;
  courseId?: number | null;
  email?: string | null;
  mobile?: string | null;
  durationMs?: number | null;
};

export function reportLeadFailure(f: LeadFailure) {
  try {
    const body = JSON.stringify({
      ...f,
      message: f.message ? String(f.message).slice(0, 255) : null,
      pageUrl: `${window.location.pathname}${window.location.search}`.slice(0, 255)
    });
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/leads/client-log', blob)) return;
    void fetch('/api/leads/client-log', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
  } catch { /* ignore */ }
}
