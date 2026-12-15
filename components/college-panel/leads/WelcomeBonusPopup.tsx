'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Gift } from 'lucide-react';
import { COPY, Modal } from './LeadsUi';
import { leadsApi } from './leads-client';

/**
 * #56 Welcome bonus popup. Shown while college_wallets.welcome_popup_seen_at IS NULL (decided on the server).
 * Closing it records the flag in the DB (POST .../wallet/welcome-popup-seen); nothing is kept in browser storage.
 */
export default function WelcomeBonusPopup({ instituteId, amount }: { instituteId: number; amount: number }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const close = () => {
    setOpen(false);
    leadsApi(`institutes/${instituteId}/wallet/welcome-popup-seen`, { method: 'POST' }).catch(() => undefined);
  };
  return <Modal title={<><Gift size={20} aria-hidden="true" /> Welcome to Leads</>} onClose={close} labelledBy="cpl-welcome-title"
    footer={<><Link className="cpn-btn ghost" href="/college/leads/available" onClick={close}>See available leads</Link><button type="button" className="cpn-btn" onClick={close} autoFocus>Got it</button></>}>
    <p className="cpl-welcome-text">{COPY.welcome(amount)}</p>
    <p className="muted">Use credits to unlock student leads that match the courses you offer. Try the free demo lead on the Available Leads page to see how it works.</p>
  </Modal>;
}
