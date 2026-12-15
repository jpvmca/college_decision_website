'use client';

import { useState } from 'react';
import { Lock, Sparkles, Unlock } from 'lucide-react';
import { ConfirmUnlock, ContactButtons, CrmEditor, PriceTag, TabBadge, VerifiedBadge, type CrmValue } from './LeadsUi';

/**
 * #83 Interactive demo lead: a synthetic, clearly labelled card that walks through Confirm -> Unlock (0 credits) ->
 * full contact + CRM preview. Pure client-side: no API call, no credits, no ledger row, no cap effect, not a real student.
 */
const DEMO = {
  masked: { name: 'Aarav S.', phone: '98******10', email: 'aa****@example.com' },
  full: { name: 'Aarav Sharma (demo)', mobile: null as string | null, phoneText: '+91 98XXX XXX10 (demo number)', email: 'demo.student@example.com' },
  course: 'B.Sc. (demo course)', place: 'Navi Mumbai, Maharashtra', exam: 'CUET UG · 620 / 800'
};

export default function DemoLead({ balance, defaultOpen }: { balance: number; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [step, setStep] = useState<'masked' | 'confirm' | 'unlocked'>('masked');
  const [crm, setCrm] = useState<CrmValue>({ status: 'new', notes: null, follow_up_date: null });
  if (!open) {
    return <div className="cpl-demo-bar">
      <Sparkles size={16} aria-hidden="true" />
      <span>New to leads? See how unlocking works with a free demo lead.</span>
      <button type="button" className="cpn-btn small ghost" onClick={() => setOpen(true)}>Try Demo Lead (0 credits)</button>
    </div>;
  }
  return <section className="cpl-demo" aria-label="Demo lead">
    <div className="cpl-demo-head">
      <div><strong><Sparkles size={16} aria-hidden="true" /> Try Demo Lead (0 credits)</strong>
        <p className="muted small">A sample student, not a real lead. Walk through the same steps you use for real leads: no credits are charged.</p></div>
      <button type="button" className="cpn-btn small ghost" onClick={() => { setOpen(false); setStep('masked'); }}>Hide demo</button>
    </div>
    <article className={`cpl-card demo${step === 'unlocked' ? ' unlocked' : ''}`}>
      <span className="cpl-demo-ribbon">DEMO</span>
      <div className="cpl-card-top">
        <div>
          <h3>{step === 'unlocked' ? DEMO.full.name : DEMO.masked.name}</h3>
          <div className="cpl-card-badges"><TabBadge tab="city" /><VerifiedBadge verified /></div>
        </div>
        <PriceTag base={0} final={0} />
      </div>
      <dl className="cpl-facts">
        <div><dt>Course</dt><dd>{DEMO.course}</dd></div>
        <div><dt>Location</dt><dd>{DEMO.place}</dd></div>
        <div><dt>Exam &amp; score</dt><dd>{DEMO.exam}</dd></div>
        <div><dt>Lead age</dt><dd>12 min ago</dd></div>
        <div><dt>Phone</dt><dd>{step === 'unlocked' ? DEMO.full.phoneText : DEMO.masked.phone}</dd></div>
        <div><dt>Email</dt><dd>{step === 'unlocked' ? DEMO.full.email : DEMO.masked.email}</dd></div>
      </dl>
      {step !== 'unlocked'
        ? <div className="cpl-card-actions"><button type="button" className="cpn-btn" onClick={() => setStep('confirm')}><Lock size={15} aria-hidden="true" /> Unlock</button></div>
        : <>
          <div className="cpl-card-actions"><span className="cpl-ok"><Unlock size={15} aria-hidden="true" /> Demo unlocked: real leads show the student&apos;s phone and email here.</span><ContactButtons mobile={DEMO.full.mobile} /></div>
          <div className="cpl-demo-crm">
            <p className="small muted">After a real unlock the lead moves to <strong>Unlocked Leads</strong>, where you track it like this (demo values are not saved):</p>
            <CrmEditor idPrefix="demo" value={crm} onSave={async (v) => { setCrm(v); }} />
            <button type="button" className="cpn-btn small ghost" onClick={() => { setStep('masked'); setCrm({ status: 'new', notes: null, follow_up_date: null }); }}>Reset demo</button>
          </div>
        </>}
    </article>
    {step === 'confirm' ? <ConfirmUnlock demo price={0} balance={balance} onClose={() => setStep('masked')} onConfirm={() => setStep('unlocked')} /> : null}
  </section>;
}
