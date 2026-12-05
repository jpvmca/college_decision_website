'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Phones only: shows the first few lines of a long hero intro with a "Read more" toggle, so the
 * list / tool below it starts higher on the screen. The full text is always in the HTML (clamped
 * with CSS in app/mobile.css), and on wider screens nothing is clamped and the toggle is hidden.
 */
export default function MobileClamp({ children, lines = 4, className = '' }: { children: ReactNode; lines?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    // Only meaningful while the CSS clamp is active (phone widths): elsewhere the two heights match.
    const measure = () => { if (!open) setOverflows(el.scrollHeight > el.clientHeight + 6); };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open]);

  return <div className={`m-clamp${open ? ' is-open' : ''}${overflows ? ' has-more' : ''}${className ? ` ${className}` : ''}`} style={{ ['--m-clamp-lines' as string]: lines }}>
    <div ref={bodyRef} className="m-clamp-body">{children}</div>
    <button type="button" className="m-clamp-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      {open ? 'Show less' : 'Read more'}<ChevronDown size={14} aria-hidden="true" />
    </button>
  </div>;
}
