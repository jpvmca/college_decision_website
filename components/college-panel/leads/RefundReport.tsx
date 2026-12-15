'use client';

import { useState } from 'react';
import { CircleAlert, Flag } from 'lucide-react';
import { formatIst } from '../../../lib/college-panel-types';
import { REFUND_REASONS, REFUND_REASON_LABEL, credits, type RefundReason, type UnlockedLead } from '../../../lib/college-leads-types';
import { Modal } from './LeadsUi';

/** Exact UI copy for "Report invalid lead" (#34-#39). */
export const REFUND_COPY = {
  button: 'Report invalid lead',
  title: 'Report invalid lead',
  closed: 'Refund window closed',
  pending: 'Refund requested',
  pendingSub: 'Pending review',
  refunded: 'Refunded',
  rejected: 'Refund rejected',
  refundedNotice: (n: number) => `${credits(n)} credits have been refunded to your wallet.`,
  noteRequired: 'Please add a note when you choose Other.'
};

/** Refund state on an unlocked lead card: button / window closed / Pending / Refunded / Rejected + admin note. */
export function RefundStatusBlock({ lead, onReport }: { lead: UnlockedLead; onReport: () => void }) {
  const status = lead.refund_status;
  if (status === 'pending') {
    return <div className="cpl-refund pending" role="status">
      <span className="cpl-badge pending">{REFUND_COPY.pending}</span>
      <span className="muted small">{REFUND_COPY.pendingSub}{lead.refund_reason ? ` · ${REFUND_REASON_LABEL[lead.refund_reason]}` : ''}{lead.refund_requested_at ? ` · sent ${formatIst(lead.refund_requested_at)}` : ''}</span>
    </div>;
  }
  if (status === 'approved' || (lead.is_refunded && !status)) {
    const amount = lead.refund_amount ?? lead.price.final_price;
    return <div className="cpl-refund approved" role="status">
      <span className="cpl-badge refunded">{REFUND_COPY.refunded} · {credits(amount)} credits</span>
      <span className="small">{REFUND_COPY.refundedNotice(amount)}</span>
      {lead.refund_admin_note ? <span className="muted small">Note from CollegeDecision: {lead.refund_admin_note}</span> : null}
    </div>;
  }
  if (status === 'rejected') {
    return <div className="cpl-refund rejected" role="status">
      <span className="cpl-badge rejected">{REFUND_COPY.rejected}</span>
      {lead.refund_admin_note ? <p className="cpl-refund-note"><strong>Reason from CollegeDecision:</strong> {lead.refund_admin_note}</p> : null}
    </div>;
  }
  if (lead.can_request_refund) {
    return <div className="cpl-refund">
      <button type="button" className="cpn-btn small ghost cpl-report-btn" onClick={onReport}><Flag size={14} aria-hidden="true" /> {REFUND_COPY.button}</button>
      {lead.refund_window_expires_at ? <span className="muted small">Until {formatIst(lead.refund_window_expires_at)}</span> : null}
    </div>;
  }
  return <div className="cpl-refund"><span className="muted small cpl-refund-closed">{REFUND_COPY.closed}</span></div>;
}

/** Modal: reasons Fake lead / Test lead / Wrong number / Duplicate / Other (note required for Other). */
export function ReportInvalidLeadModal({ lead, onClose, onSubmit }: { lead: UnlockedLead; onClose: () => void; onSubmit: (reason: RefundReason, note: string) => Promise<void> }) {
  const [reason, setReason] = useState<RefundReason | ''>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const noteMissing = reason === 'other' && !note.trim();
  const submit = async () => {
    setTouched(true);
    if (!reason) { setError('Choose a reason.'); return; }
    if (noteMissing) { setError(REFUND_COPY.noteRequired); return; }
    setBusy(true); setError('');
    try {
      await onSubmit(reason, note.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the report.');
      setBusy(false);
    }
  };
  return <Modal title={<><Flag size={18} aria-hidden="true" /> {REFUND_COPY.title}</>} onClose={busy ? () => undefined : onClose} labelledBy="cpl-refund-title"
    footer={<><button type="button" className="cpn-btn ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <button type="button" className="cpn-btn" onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button></>}>
    <p className="muted small" style={{ marginTop: 0 }}>{lead.name || 'Student'} · {lead.course.name || 'Course'} · {credits(lead.price.final_price)} credits. If our team approves, the full {credits(lead.price.final_price)} credits come back to your wallet.</p>
    <fieldset className="cpl-refund-reasons">
      <legend>Reason</legend>
      {REFUND_REASONS.map((r) => <label key={r} className={reason === r ? 'on' : ''}>
        <input type="radio" name="refund-reason" value={r} checked={reason === r} onChange={() => { setReason(r); setError(''); }} /> {REFUND_REASON_LABEL[r]}
      </label>)}
    </fieldset>
    <label className="cpl-refund-note-field" htmlFor="cpl-refund-note">Note {reason === 'other' ? <span className="cpl-req">(required)</span> : <span className="muted small">(optional)</span>}
      <textarea id="cpl-refund-note" rows={3} maxLength={1000} value={note} onChange={(e) => { setNote(e.target.value); setError(''); }}
        aria-invalid={touched && noteMissing} placeholder="What is wrong with this lead?" />
    </label>
    {error ? <p className="cpl-err" role="alert"><CircleAlert size={14} aria-hidden="true" /> {error}</p> : null}
  </Modal>;
}
