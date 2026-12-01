import type { NextRequest } from 'next/server';

export const backendUrl = () => process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1';

/** Visitor IP as seen by the website (nginx sets X-Forwarded-For / X-Real-IP), forwarded to the backend. */
export function visitorIpHeaders(request: NextRequest): Record<string, string> {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip')?.trim();
  const headers: Record<string, string> = forwarded ? { 'x-forwarded-for': forwarded } : {};
  // Real browser user agent for the backend's lead submission log (the proxy fetch itself sends "node").
  const ua = request.headers.get('user-agent')?.slice(0, 255);
  if (ua) headers['x-visitor-user-agent'] = ua;
  return headers;
}
