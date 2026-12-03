'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * Sitewide mobile breadcrumbs: keep the last crumb's full text in the DOM
 * (SEO / aria-current unchanged) and add title + keyboard/tap hooks so CSS
 * can ellipsis it on small screens and reveal the full label on hover, focus or tap.
 */
const CURRENT = 'nav.breadcrumb [aria-current="page"]';

type Tip = { text: string; top: number; right: number };

function enhance(node: HTMLElement) {
  const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return;
  if (node.getAttribute('data-crumb-full') !== text) node.setAttribute('data-crumb-full', text);
  if (!node.hasAttribute('tabindex')) node.tabIndex = 0;
  // Native title tooltip on hover devices; on coarse pointers the fixed tooltip covers tap/focus.
  const coarse = window.matchMedia('(hover: none)').matches;
  if (coarse) {
    if (node.hasAttribute('title')) node.removeAttribute('title');
  } else if (node.getAttribute('title') !== text) {
    node.setAttribute('title', text);
  }
}

function allCurrent() {
  return Array.from(document.querySelectorAll<HTMLElement>(CURRENT));
}

function tipFor(el: HTMLElement): Tip | null {
  if (window.innerWidth > 768) return null;
  // Only reveal when the last crumb is actually ellipsised.
  if (el.scrollWidth <= el.clientWidth + 1) return null;
  const text = (el.getAttribute('data-crumb-full') || el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const rect = el.getBoundingClientRect();
  // Align the tooltip's right edge with the last crumb, with an 8px viewport gutter.
  const right = Math.max(8, window.innerWidth - rect.right);
  return { text, top: rect.bottom + 6, right };
}

export default function BreadcrumbMobile() {
  const pathname = usePathname();
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    allCurrent().forEach(enhance);
    setTip(null);

    const openFrom = (el: HTMLElement | null) => {
      if (!el) {
        setTip(null);
        return;
      }
      enhance(el);
      setTip(tipFor(el));
    };

    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest?.(CURRENT) as HTMLElement | null;
      allCurrent().forEach((el) => {
        if (el === target) {
          el.classList.add('is-crumb-open');
          if (document.activeElement !== el) el.focus();
        } else {
          el.classList.remove('is-crumb-open');
          if (document.activeElement === el) el.blur();
        }
      });
      openFrom(target);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      allCurrent().forEach((el) => {
        el.classList.remove('is-crumb-open');
        if (document.activeElement === el) el.blur();
      });
      setTip(null);
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = (event.target as Element | null)?.closest?.(CURRENT) as HTMLElement | null;
      if (target) openFrom(target);
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = (event.target as Element | null)?.closest?.(CURRENT) as HTMLElement | null;
      if (target) openFrom(target);
    };

    const onPointerOut = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = (event.target as Element | null)?.closest?.(CURRENT) as HTMLElement | null;
      if (!target) return;
      const next = event.relatedTarget as Element | null;
      if (next && target.contains(next)) return;
      if (target.classList.contains('is-crumb-open') || document.activeElement === target) return;
      setTip(null);
    };

    const hideOnScroll = () => setTip(null);

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    window.addEventListener('scroll', hideOnScroll, true);
    const observer = new MutationObserver(() => allCurrent().forEach(enhance));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('scroll', hideOnScroll, true);
      observer.disconnect();
    };
  }, [pathname]);

  if (!tip) return null;
  return (
    <div className="breadcrumb-full-tip" role="tooltip" style={{ top: tip.top, right: tip.right }}>
      {tip.text}
    </div>
  );
}
