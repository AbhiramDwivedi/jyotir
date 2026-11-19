import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

/**
 * R2: the technical layer behind a chevron. A native <details>, closed by default (keyboard
 * accessible through its <summary>); printing opens it (print-prep.tsx, and the print CSS where
 * the beforeprint hook does not run), so the PDF stays complete.
 */
export function Chevron({
  summary,
  children,
  testId,
  className,
}: {
  summary: string;
  children: ReactNode;
  testId?: string;
  className?: string;
}) {
  return (
    <details className={cn('chevron rounded-md', className)} data-testid={testId}>
      <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          className="chevron-icon shrink-0 transition-transform"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
        {summary}
      </summary>
      <div className="mt-3 flex flex-col gap-4 border-l-2 border-primary/40 pl-4">{children}</div>
    </details>
  );
}
