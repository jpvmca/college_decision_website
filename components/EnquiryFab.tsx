'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { LEAD_PREFS_EVENT, pageContext, readPrefs } from '../lib/student-lead';
import { openEnquiryPopup } from '../lib/college-apply';
import { track } from '../lib/journey/track';

/** Same pages where the auto enquiry popup and the Saathi launcher stay out of the way. */
const HIDDEN = /^\/(contact|privacy-policy|terms-and-conditions|disclaimer|for-colleges|college|saathi|college-decision-saathi)(\/|$)/;

/** The button slides in this long after the page loads, then shrinks to the icon alone. */
const SHOW_AFTER_MS = 4000;
const ICON_ONLY_AFTER_MS = 4500;

/**
 * Phones only (CSS): floating "Apply now" pill above the CD Saathi launcher that opens the site enquiry form.
 * It slides in from the right a few seconds after load, draws attention, then drops its label and stays as an icon.
 * College profiles have their own fixed Apply bar, so it is not shown there; it also goes away once the
 * student has submitted the form on this device.
 */
export default function EnquiryFab() {
  const pathname = usePathname() || '/';
  const [registered, setRegistered] = useState(true);
  const [stage, setStage] = useState<'waiting' | 'label' | 'icon'>('waiting');

  useEffect(() => {
    const sync = () => setRegistered(Boolean(readPrefs().submittedAt));
    sync();
    window.addEventListener(LEAD_PREFS_EVENT, sync);
    return () => window.removeEventListener(LEAD_PREFS_EVENT, sync);
  }, []);

  useEffect(() => {
    const show = window.setTimeout(() => setStage('label'), SHOW_AFTER_MS);
    const shrink = window.setTimeout(() => setStage('icon'), SHOW_AFTER_MS + ICON_ONLY_AFTER_MS);
    return () => { window.clearTimeout(show); window.clearTimeout(shrink); };
  }, []);

  if (stage === 'waiting' || registered || HIDDEN.test(pathname) || pageContext(pathname).pageType === 'college_profile') return null;

  return (
    <button
      type="button"
      className={`enq-fab${stage === 'icon' ? ' is-icon' : ''}`}
      aria-label="Apply now"
      aria-haspopup="dialog"
      onClick={() => { track('click_apply', { source: 'floating_button' }); openEnquiryPopup(); }}
    >
      <span className="enq-fab-icon" aria-hidden="true"><GraduationCap size={17} /></span>
      <span className="enq-fab-text">Apply now</span>
    </button>
  );
}
