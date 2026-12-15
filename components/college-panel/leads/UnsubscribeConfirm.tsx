'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

/** Signed 1-click unsubscribe (#68): runs once in the browser (link scanners that do not run scripts do not unsubscribe). */
export default function UnsubscribeConfirm({ token }: { token: string | null }) {
  const [state, setState] = useState<{ status: 'working' | 'done' | 'error'; message: string; detail?: string }>(
    token ? { status: 'working', message: 'Unsubscribing…' } : { status: 'error', message: 'This unsubscribe link is invalid or incomplete.' }
  );
  const ran = useRef(false);
  useEffect(() => {
    if (!token || ran.current) return;
    ran.current = true;
    (async () => {
      try {
        const res = await fetch(`/api/college-panel/leads/alerts/unsubscribe?token=${encodeURIComponent(token)}`, { method: 'POST', cache: 'no-store' });
        const json = await res.json().catch(() => ({})) as { error?: string; message?: string; data?: { college_name?: string | null; email_masked?: string } };
        if (!res.ok) { setState({ status: 'error', message: json.error || 'This unsubscribe link is invalid or incomplete.' }); return; }
        const who = [json.data?.college_name, json.data?.email_masked].filter(Boolean).join(' · ');
        setState({ status: 'done', message: json.message || 'You have been unsubscribed from lead alert emails.', detail: who });
      } catch {
        setState({ status: 'error', message: 'Could not reach CollegeDecision. Please try the link again.' });
      }
    })();
  }, [token]);
  return <div className="cpn-card cpl-unsub" data-state={state.status}>
    <h1>{state.status === 'done' ? 'You are unsubscribed' : state.status === 'error' ? 'Link not valid' : 'Unsubscribing…'}</h1>
    <p className={state.status === 'error' ? 'cpn-alert err' : state.status === 'done' ? 'cpn-alert ok' : 'muted'} role="status">{state.message}</p>
    {state.detail ? <p className="muted">{state.detail}</p> : null}
    {state.status === 'done' ? <p>You will not get lead alert emails any more. You can turn them on again any time in your college panel.</p> : null}
    <p><Link className="cpn-btn" href="/college/leads/alerts">Manage lead alerts</Link></p>
  </div>;
}
