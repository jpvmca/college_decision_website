'use client';

import { useEffect, useState } from 'react';

/** Same breakpoint as the mobile layout in app/cd-saathi.css. */
export const SAATHI_MOBILE_MAX_WIDTH_PX = 640;

/**
 * Auto shortlist nudge is blocked on small viewports and touch-first devices.
 * matchMedia is used so the bubble is never mounted (CSS hide alone can still
 * steal focus or scroll). Pointer-fine desktops on a large screen are unchanged.
 */
const NUDGE_BLOCKED_QUERY = `(max-width: ${SAATHI_MOBILE_MAX_WIDTH_PX}px), (pointer: coarse)`;

export function isSaathiNudgeBlocked(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.matchMedia(NUDGE_BLOCKED_QUERY).matches;
  } catch {
    return false;
  }
}

export function useSaathiNudgeBlocked(): boolean {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia(NUDGE_BLOCKED_QUERY);
    } catch {
      return;
    }
    const update = () => setBlocked(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return blocked;
}
