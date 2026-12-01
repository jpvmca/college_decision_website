'use client';

import { useEffect, useState } from 'react';

/** Days until the exam, counted against midnight IST so every visitor (and the server) gets the same date. */
function remaining(target: string) {
  const value = new Date(`${target}T00:00:00+05:30`).getTime() - Date.now();
  return Math.max(0, Math.ceil(value / 86400000));
}

/**
 * Rendered only after mount. Computing it during SSR caused React hydration error #418 (text mismatch):
 * the server (UTC, and ISR-cached HTML from an earlier day) and the browser disagreed on the day count.
 */
export default function ExamCountdown({ date }: { date: string }) {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setDays(remaining(date));
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, [date]);

  if (!days || days <= 0) return null;
  return <span className="exam-countdown" aria-label={`${days} days until the exam`}>Starts in {days} {days === 1 ? 'day' : 'days'}</span>;
}
