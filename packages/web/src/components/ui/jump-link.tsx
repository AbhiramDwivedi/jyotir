'use client';

import type { ComponentProps } from 'react';

/**
 * An in-page link that scrolls to and focuses its target without touching location.hash:
 * on the report the fragment carries the share data (#v1:...), so a plain #anchor would
 * replace the chart. The href stays for the link's semantics and for copying.
 */
export function JumpLink({ to, onClick, ...props }: ComponentProps<'a'> & { to: string }) {
  return (
    <a
      href={`#${to}`}
      onClick={(e) => {
        onClick?.(e);
        const el = document.getElementById(to);
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ block: 'start' });
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus({ preventScroll: true });
      }}
      {...props}
    />
  );
}
