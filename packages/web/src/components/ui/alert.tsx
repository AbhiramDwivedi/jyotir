import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

const TONE = {
  info: 'border-border bg-secondary',
  warning: 'border-gold bg-card',
  error: 'border-destructive bg-card',
} as const;

export function Alert({
  className,
  tone = 'info',
  ...props
}: ComponentProps<'div'> & { tone?: keyof typeof TONE }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-lg border-l-4 border px-4 py-3 text-sm', TONE[tone], className)}
      {...props}
    />
  );
}
