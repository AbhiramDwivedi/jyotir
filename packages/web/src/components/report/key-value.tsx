import type { ReactNode } from 'react';

/** A two-column definition table. */
export function KeyValue({
  rows,
  caption,
}: {
  rows: readonly (readonly [string, ReactNode])[];
  caption: string;
}) {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-b border-border last:border-0">
            <th scope="row" className="w-2/5 py-2 pr-3 text-left font-medium text-muted-foreground">
              {k}
            </th>
            <td className="py-2">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
