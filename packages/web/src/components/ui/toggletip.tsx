'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

/**
 * A toggletip: a button that shows a small non-modal note under it. Works by mouse, touch
 * (tap to open, tap elsewhere to close) and keyboard (Enter/Space toggle, Escape closes and
 * keeps focus on the button). The note follows the button in the DOM and is linked with
 * aria-expanded / aria-controls, so screen readers reach it next.
 */
export function Toggletip({
  label,
  children,
  className,
  triggerClassName,
  testId,
}: {
  /** The button's content (a glossary term, a badge). */
  label: ReactNode;
  children: ReactNode;
  className?: string;
  triggerClassName?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent): void => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  // Keep the note inside the viewport on narrow screens (no horizontal page scroll).
  useLayoutEffect(() => {
    if (!open || !note.current) {
      setShift(0);
      return;
    }
    const r = note.current.getBoundingClientRect();
    const over = r.right - (window.innerWidth - 8);
    if (over > 0) setShift(-Math.min(over, Math.max(0, r.left - 8)));
  }, [open]);

  return (
    <span
      ref={wrap}
      className={cn('relative inline', className)}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
          wrap.current?.querySelector('button')?.focus();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        className={triggerClassName}
        data-testid={testId}
        onClick={() => {
          setOpen((o) => !o);
        }}
      >
        {label}
      </button>
      <span
        id={id}
        ref={note}
        hidden={!open}
        style={shift ? { transform: `translateX(${String(shift)}px)` } : undefined}
        className="toggletip-note absolute left-0 top-full z-30 mt-1 block w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-popover p-3 text-left text-sm font-normal text-popover-foreground shadow-md"
      >
        {children}
      </span>
    </span>
  );
}
