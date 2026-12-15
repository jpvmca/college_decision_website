'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Optional mobile verification step shown right after a student registers (lead marketplace #27-#29).
 * The registration is already saved; this step only sets "Mobile verified". The student can always skip.
 * Identity = the signed student token from /api/students/register; the code goes to the mobile on the student row.
 */
type Props = { token: string; mobileLabel: string; onDone: (verified: boolean) => void };

type Phase = 'sending' | 'enter' | 'verifying' | 'verified';

export default function StudentOtpStep({ token, mobileLabel, onDone }: Props) {
  const [phase, setPhase] = useState<Phase>('sending');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentOnce = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const send = useCallback(async () => {
    setError(''); setInfo('');
    setPhase((p) => (p === 'verified' ? p : 'sending'));
    try {
      const res = await fetch('/api/students/otp/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.data?.alreadyVerified) { setPhase('verified'); return; }
      if (!res.ok) {
        const retry = Number(json?.retryAfterSeconds) || 0;
        if (retry > 0 && retry < 3600) setCooldown(retry);
        setError(typeof json?.error === 'string' ? json.error : 'We could not send the code right now. You can skip this step; your registration is saved.');
        setPhase('enter');
        return;
      }
      setCooldown(Number(json?.data?.resendAfterSeconds) || 60);
      setInfo('Code sent.');
      setPhase('enter');
      window.setTimeout(() => inputRef.current?.focus(), 50);
    } catch {
      setError('We could not reach the server. You can skip this step; your registration is saved.');
      setPhase('enter');
    }
  }, [token]);

  useEffect(() => {
    if (sentOnce.current) return;
    sentOnce.current = true;
    void send();
  }, [send]);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code.'); inputRef.current?.focus(); return; }
    setError(''); setInfo('');
    setPhase('verifying');
    try {
      const res = await fetch('/api/students/otp/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, code }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.data?.verified) { setPhase('verified'); return; }
      setError(typeof json?.error === 'string' ? json.error : 'The code is incorrect. Please try again.');
      setPhase('enter');
      setCode('');
      inputRef.current?.focus();
    } catch {
      setError('We could not reach the server. Please try again or skip.');
      setPhase('enter');
    }
  }

  if (phase === 'verified') {
    return (
      <div className="lead-otp" role="status">
        <div className="lead-done-icon" aria-hidden="true">✓</div>
        <h2 id="lead-title">Mobile verified</h2>
        <p>Thanks! Your mobile number {mobileLabel} is verified.</p>
        <button type="button" className="lead-submit" onClick={() => onDone(true)}>Continue</button>
      </div>
    );
  }

  return (
    <form className="lead-otp" onSubmit={verify} noValidate>
      <span className="lead-badge">Registered ✓</span>
      <h2 id="lead-title">Verify your mobile number</h2>
      <p>Enter the 6-digit code we sent to {mobileLabel}</p>
      <label className="lead-field lead-otp-field">
        <span className="lead-otp-label">6-digit code</span>
        <input
          ref={inputRef} name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="••••••"
          value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
          aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'lead-otp-err' : undefined} disabled={phase === 'sending'}
        />
        {error ? <em id="lead-otp-err" role="alert">{error}</em> : null}
        {!error && info ? <small className="lead-otp-info">{info}</small> : null}
      </label>
      <button type="submit" className="lead-submit" disabled={phase !== 'enter' || code.length !== 6}>{phase === 'verifying' ? 'Verifying…' : phase === 'sending' ? 'Sending code…' : 'Verify'}</button>
      <div className="lead-otp-actions">
        <button type="button" className="lead-otp-link" onClick={() => void send()} disabled={cooldown > 0 || phase === 'sending' || phase === 'verifying'}>
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
        <button type="button" className="lead-otp-link" onClick={() => onDone(false)}>Skip for now</button>
      </div>
    </form>
  );
}
