import type { Notice } from '../../lib/report-model';
import { Alert } from '../ui/alert';

/** Engine diagnostics in plain words (warnings like TZDATA_KNOWN_GAP shown politely). */
export function Notices({ items }: { items: readonly Notice[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="notices">
      {items.map((n, i) => (
        <Alert
          key={`${n.code}-${String(i)}`}
          tone={n.tone}
          data-code={n.code}
          className="print-keep"
        >
          {n.text}
        </Alert>
      ))}
    </div>
  );
}
