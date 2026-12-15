'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, Bell, BellOff, CircleAlert, Mail, MailWarning } from 'lucide-react';
import { LeadApiError, leadsApi } from './leads-client';
import { Toasts, useToasts } from './LeadsUi';

/** Lead alert email settings (Phase 5A, #59-#72). The college comes from the session (+ owned id). */
export type AlertSettings = {
  institute_id: number; enabled: boolean; alert_email: string | null; email_verified: boolean; email_verified_at: string | null;
  pending_email: string | null; notify_self: boolean; notify_city: boolean; frequency: 'instant' | 'daily';
  paused_due_to_bounce: boolean; bounce_reason: string | null; paused_at: string | null; unsubscribed_at: string | null;
  status: 'on' | 'off' | 'needs_verification' | 'paused_bounce' | 'unsubscribed' | 'on_global_off';
  bounce_warning: { title: string; message: string } | null;
  global_enabled: boolean; daily_limit: number; batch_minutes: number; sent_today: number;
};

const ist = (v: string | null) => v ? new Date(v).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' IST' : '';
const errText = (e: unknown, fallback: string) => e instanceof Error ? e.message : fallback;

export default function LeadAlertsSettings({ instituteId, initial, suggestedEmail }: { instituteId: number; initial: AlertSettings | null; suggestedEmail?: string | null }) {
  const base = `institutes/${instituteId}/leads/alerts`;
  const [s, setS] = useState<AlertSettings | null>(initial);
  const [loadError, setLoadError] = useState('');
  const [email, setEmail] = useState(initial?.pending_email || initial?.alert_email || suggestedEmail || '');
  const [sentTo, setSentTo] = useState<string | null>(initial?.pending_email || null);
  const [cooldown, setCooldown] = useState(0);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'' | 'send' | 'verify' | 'save'>('');
  const [emailMsg, setEmailMsg] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const { toasts, push, dismiss } = useToasts();
  const codeRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    try {
      const r = await leadsApi<{ data: AlertSettings }>(`${base}/settings`);
      setS(r.data); setLoadError('');
    } catch (e) { setLoadError(errText(e, 'Could not load lead alert settings.')); }
  }, [base]);
  useEffect(() => { if (!initial) void reload(); }, [initial, reload]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const save = async (body: Record<string, unknown>, okText?: string) => {
    setBusy('save');
    try {
      const r = await leadsApi<{ data: AlertSettings; message?: string }>(`${base}/settings`, { method: 'PATCH', body });
      setS(r.data);
      push(okText || r.message || 'Saved', 'ok');
    } catch (e) {
      push(errText(e, 'Could not save.'), 'err');
      void reload();
    } finally { setBusy(''); }
  };

  const sendCode = async () => {
    setBusy('send'); setEmailMsg(null);
    try {
      const r = await leadsApi<{ data: { email: string; resend_after_seconds: number }; message: string }>(`${base}/email/send-otp`, { method: 'POST', body: { email } });
      setSentTo(r.data.email); setEmail(r.data.email); setCode('');
      setCooldown(r.data.resend_after_seconds || 60);
      setEmailMsg({ tone: 'info', text: r.message });
      setTimeout(() => codeRef.current?.focus(), 50);
      void reload();
    } catch (e) {
      if (e instanceof LeadApiError && e.code === 'cooldown') setCooldown(Number(e.body.retry_after_seconds) || 60);
      setEmailMsg({ tone: 'err', text: errText(e, 'Could not send the code.') });
    } finally { setBusy(''); }
  };

  const verify = async () => {
    setBusy('verify'); setEmailMsg(null);
    try {
      const r = await leadsApi<{ data: AlertSettings; message: string }>(`${base}/email/verify-otp`, { method: 'POST', body: { code, email: sentTo } });
      setS(r.data); setSentTo(null); setCode(''); setCooldown(0);
      setEmailMsg({ tone: 'ok', text: r.message });
      push(r.message, 'ok');
    } catch (e) {
      setEmailMsg({ tone: 'err', text: errText(e, 'Could not verify the code.') });
    } finally { setBusy(''); }
  };

  if (!s) return <div className="cpn-card">{loadError ? <p className="cpn-alert err">{loadError}</p> : <p className="muted">Loading…</p>}</div>;

  const canEnable = s.email_verified && Boolean(s.alert_email) && !s.paused_due_to_bounce;
  const emailIsCurrent = email.trim().toLowerCase() === (s.alert_email || '').toLowerCase() && s.email_verified;
  const toggle = () => {
    if (!s.enabled && !canEnable) { push(s.paused_due_to_bounce ? 'Verify your alert email again to turn alerts back on.' : 'Verify your alert email before turning on lead alerts.', 'warn'); return; }
    void save({ enabled: !s.enabled }, !s.enabled ? 'Lead alerts are on.' : 'Lead alerts are off.');
  };

  return <div className="cpl-alerts">
    {s.bounce_warning ? <div className="cpn-alert err cpl-alerts-banner" role="alert" data-testid="bounce-banner">
      <MailWarning size={20} aria-hidden="true" />
      <div><strong>{s.bounce_warning.title}</strong><p>{s.bounce_warning.message}</p>{s.paused_at ? <small>Paused on {ist(s.paused_at)}</small> : null}</div>
    </div> : null}
    {!s.global_enabled ? <div className="cpn-alert warn cpl-alerts-banner" role="status"><CircleAlert size={18} aria-hidden="true" /><div>Lead alert emails are paused by CollegeDecision right now. Your settings are saved and alerts will resume automatically.</div></div> : null}
    {s.status === 'unsubscribed' ? <div className="cpn-alert info cpl-alerts-banner" role="status"><BellOff size={18} aria-hidden="true" /><div>You unsubscribed from lead alert emails{s.unsubscribed_at ? ` on ${ist(s.unsubscribed_at)}` : ''}. Turn the switch on to get them again.</div></div> : null}

    <section className="cpn-card cpl-alerts-master">
      <div className="cpl-alerts-row">
        <div>
          <h2>{s.enabled ? <Bell size={18} aria-hidden="true" /> : <BellOff size={18} aria-hidden="true" />} Email me about new leads</h2>
          <p className="muted">{s.enabled
            ? `On · ${s.frequency === 'daily' ? 'Daily summary' : `Instant (batched every ${s.batch_minutes} minutes)`} to ${s.alert_email}`
            : canEnable ? 'Off. Turn on to get an email when new Self or City leads arrive.' : s.paused_due_to_bounce ? 'Paused because emails bounced. Verify your alert email again below.' : 'Off. Verify your alert email below, then turn alerts on.'}</p>
        </div>
        <button type="button" role="switch" aria-checked={s.enabled} aria-label="Lead alerts" data-testid="alerts-switch"
          className={`cpl-switch${s.enabled ? ' on' : ''}${!s.enabled && !canEnable ? ' locked' : ''}`} disabled={busy === 'save'} onClick={toggle}>
          <span className="cpl-switch-knob" />
        </button>
      </div>
    </section>

    <section className="cpn-card">
      <h2><Mail size={18} aria-hidden="true" /> Alert email</h2>
      {s.alert_email ? <p className="cpl-alerts-current">
        Current: <strong>{s.alert_email}</strong>{' '}
        {s.email_verified && !s.paused_due_to_bounce ? <span className="cpl-badge ok" data-testid="verified-badge"><BadgeCheck size={13} aria-hidden="true" /> Verified</span>
          : s.paused_due_to_bounce ? <span className="cpl-badge warn">Bounced</span> : <span className="cpl-badge muted">Pending verification</span>}
      </p> : <p className="muted">No alert email yet. Add the email where your admissions team wants new lead alerts.</p>}
      {s.pending_email && s.pending_email !== s.alert_email ? <p className="muted small">Waiting for verification: {s.pending_email}{s.alert_email && s.email_verified ? `. Alerts keep going to ${s.alert_email} until the new email is verified.` : ''}</p> : null}
      <div className="cpl-alerts-email">
        <label htmlFor="alert-email" className="sr-only">Alert email</label>
        <input id="alert-email" className="cpn-input" type="email" inputMode="email" autoComplete="email" placeholder="admissions@yourcollege.edu.in" value={email}
          onChange={(e) => { setEmail(e.target.value); setEmailMsg(null); }} maxLength={190} />
        <button type="button" className="cpn-btn" onClick={sendCode} disabled={busy !== '' || cooldown > 0 || !email.trim() || (emailIsCurrent && !s.paused_due_to_bounce)}>
          {busy === 'send' ? 'Sending…' : cooldown > 0 ? `Resend code in ${cooldown}s` : sentTo ? 'Resend code' : 'Send verification code'}
        </button>
      </div>
      {sentTo ? <div className="cpl-alerts-otp">
        <label htmlFor="alert-otp">Enter the 6-digit code we sent to {sentTo}</label>
        <div className="cpl-alerts-email">
          <input id="alert-otp" ref={codeRef} className="cpn-input cpl-otp-input" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="••••••"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} onKeyDown={(e) => { if (e.key === 'Enter' && code.length === 6) void verify(); }} />
          <button type="button" className="cpn-btn" onClick={verify} disabled={busy !== '' || code.length !== 6}>{busy === 'verify' ? 'Verifying…' : 'Verify'}</button>
        </div>
        <small className="muted">The code expires in 10 minutes. After 5 wrong tries, request a new code.</small>
      </div> : null}
      {emailMsg ? <p className={`cpl-alerts-msg ${emailMsg.tone}`} role="status">{emailMsg.text}</p> : null}
    </section>

    <section className="cpn-card">
      <h2>Lead types</h2>
      <div className="cpl-alerts-options">
        <label className="cpl-check"><input type="checkbox" checked={s.notify_self} disabled={busy === 'save'} onChange={(e) => void save({ notify_self: e.target.checked })} />
          <span><strong>Self leads</strong><small>Students who asked about your college directly.</small></span></label>
        <label className="cpl-check"><input type="checkbox" checked={s.notify_city} disabled={busy === 'save'} onChange={(e) => void save({ notify_city: e.target.checked })} />
          <span><strong>City leads</strong><small>New students from your city looking for courses you offer.</small></span></label>
      </div>
      <p className="muted small">State and Pan India leads are not sent by email. You can always see them in <Link href="/college/leads/available">Available Leads</Link>.</p>
    </section>

    <section className="cpn-card">
      <h2>How often</h2>
      <div className="cpl-alerts-options" role="radiogroup" aria-label="Alert frequency">
        <label className="cpl-check"><input type="radio" name="freq" value="instant" checked={s.frequency === 'instant'} disabled={busy === 'save'} onChange={() => void save({ frequency: 'instant' })} />
          <span><strong>Instant (batched every {s.batch_minutes} minutes)</strong><small>One email with all new leads, at most every {s.batch_minutes} minutes.</small></span></label>
        <label className="cpl-check"><input type="radio" name="freq" value="daily" checked={s.frequency === 'daily'} disabled={busy === 'save'} onChange={() => void save({ frequency: 'daily' })} />
          <span><strong>Daily summary</strong><small>One email a day with the new leads that are still available.</small></span></label>
      </div>
      <p className="muted small">Up to {s.daily_limit} alert emails a day · {s.sent_today} sent today. Alert emails never show a student&apos;s phone number, email or name: unlock the lead in your panel to see them. Every email has a one-click unsubscribe link.</p>
    </section>
    <Toasts toasts={toasts} dismiss={dismiss} />
  </div>;
}
