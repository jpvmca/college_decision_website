'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, CircleAlert, MessageCircle, Phone, X } from 'lucide-react';
import { CRM_LABEL, CRM_STATUSES, TAB_LABEL, credits, telHref, whatsappHref, type CrmStatus, type LeadTab } from '../../../lib/college-leads-types';

/** Exact UI copy required by the spec. */
export const COPY = {
  claimed: 'Claimed by someone',
  noLonger: 'This lead is no longer available.',
  confirm: (price: number, newBalance: number) => `Unlock this lead for ${credits(price)} credits? Your balance will be ${credits(newBalance)} credits.`,
  short: 'Not enough credits. Buy credits to unlock this lead.',
  welcome: (amount: number) => `Welcome bonus: you got ${credits(amount)} free credits!`
};

export const BUY_CREDITS_HREF = '/college/credits';

// ---- Toasts -------------------------------------------------------------------------------------------------------
export type Toast = { id: number; text: string; tone: 'info' | 'warn' | 'ok' | 'err' };
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return { toasts, push, dismiss: (id: number) => setToasts((t) => t.filter((x) => x.id !== id)) };
}
export function Toasts({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return <div className="cpl-toasts" role="status" aria-live="polite">
    {toasts.map((t) => <div key={t.id} className={`cpl-toast ${t.tone}`}>
      <span>{t.text}</span>
      <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={14} /></button>
    </div>)}
  </div>;
}

// ---- Modal --------------------------------------------------------------------------------------------------------
export function Modal({ title, onClose, children, footer, labelledBy = 'cpl-modal-title' }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; labelledBy?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="cpl-modal-backdrop" onClick={onClose}>
    <div className="cpl-modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onClick={(e) => e.stopPropagation()}>
      <div className="cpl-modal-head">
        <h2 id={labelledBy}>{title}</h2>
        <button type="button" className="cpl-icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="cpl-modal-body">{children}</div>
      {footer ? <div className="cpl-modal-foot">{footer}</div> : null}
    </div>
  </div>;
}

/** Confirm before unlocking (#79): enough credits -> confirm text; not enough -> Buy credits. */
export function ConfirmUnlock({ price, balance, busy, onConfirm, onClose, demo = false }: { price: number; balance: number; busy?: boolean; onConfirm: () => void; onClose: () => void; demo?: boolean }) {
  const enough = balance >= price;
  return <Modal title={demo ? 'Unlock demo lead' : 'Unlock lead'} onClose={onClose}
    footer={enough
      ? <><button type="button" className="cpn-btn ghost" onClick={onClose} disabled={busy}>Cancel</button><button type="button" className="cpn-btn" onClick={onConfirm} disabled={busy} autoFocus>{busy ? 'Unlocking…' : 'Confirm'}</button></>
      : <><button type="button" className="cpn-btn ghost" onClick={onClose}>Cancel</button><Link className="cpn-btn" href={BUY_CREDITS_HREF}>Buy credits</Link></>}>
    {enough ? <p className="cpl-confirm-text">{COPY.confirm(price, balance - price)}</p> : <p className="cpl-confirm-text warn"><CircleAlert size={18} aria-hidden="true" /> {COPY.short}</p>}
    {demo ? <p className="muted small">This is a demo: no credits are charged and no real student is shown.</p> : null}
  </Modal>;
}

// ---- Badges -------------------------------------------------------------------------------------------------------
export function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified
    ? <span className="cpl-badge ok"><BadgeCheck size={13} aria-hidden="true" /> Mobile verified</span>
    : <span className="cpl-badge muted">Not verified</span>;
}
export function TabBadge({ tab }: { tab: LeadTab }) {
  return <span className={`cpl-badge tab-${tab}`}>{TAB_LABEL[tab]}</span>;
}
/** Price with a struck-out base price when an offer applies (#77 hook). */
export function PriceTag({ base, final, discounted }: { base: number; final: number; discounted?: boolean }) {
  return <span className="cpl-price">
    {discounted && base !== final ? <s>{credits(base)}</s> : null}
    <strong>{credits(final)}</strong> <small>credits</small>
  </span>;
}

export function ContactButtons({ mobile }: { mobile: string | null }) {
  const tel = telHref(mobile);
  const wa = whatsappHref(mobile);
  return <span className="cpl-contact-btns">
    {tel ? <a className="cpn-btn small" href={tel}><Phone size={14} aria-hidden="true" /> Call</a> : null}
    {wa ? <a className="cpn-btn small wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} aria-hidden="true" /> WhatsApp</a> : null}
  </span>;
}

// ---- CRM editor (#81) ---------------------------------------------------------------------------------------------
export type CrmValue = { status: CrmStatus; notes: string | null; follow_up_date: string | null };
export function CrmEditor({ value, onSave, idPrefix }: { value: CrmValue; onSave: (v: CrmValue) => Promise<void>; idPrefix: string }) {
  const [status, setStatus] = useState<CrmStatus>(value.status);
  const [notes, setNotes] = useState(value.notes || '');
  const [follow, setFollow] = useState(value.follow_up_date ? String(value.follow_up_date).slice(0, 10) : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = status !== value.status || notes !== (value.notes || '') || follow !== (value.follow_up_date ? String(value.follow_up_date).slice(0, 10) : '');
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      await onSave({ status, notes: notes.trim() ? notes : null, follow_up_date: follow || null });
      setMsg({ ok: true, text: 'Saved' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not save' });
    } finally {
      setBusy(false);
    }
  };
  return <div className="cpl-crm">
    <label htmlFor={`${idPrefix}-status`}>Status
      <select id={`${idPrefix}-status`} value={status} onChange={(e) => setStatus(e.target.value as CrmStatus)}>
        {CRM_STATUSES.map((s) => <option key={s} value={s}>{CRM_LABEL[s]}</option>)}
      </select>
    </label>
    <label htmlFor={`${idPrefix}-follow`}>Follow-up date
      <input id={`${idPrefix}-follow`} type="date" value={follow} onChange={(e) => setFollow(e.target.value)} />
    </label>
    <label htmlFor={`${idPrefix}-notes`} className="cpl-crm-notes">Notes
      <textarea id={`${idPrefix}-notes`} rows={2} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call summary, next step…" />
    </label>
    <div className="cpl-crm-actions">
      <button type="button" className="cpn-btn small" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      {msg ? <span className={msg.ok ? 'cpl-ok' : 'cpl-err'}>{msg.text}</span> : null}
    </div>
  </div>;
}
