import { packLines } from './geometry';

export const LABEL_SIZE = 14;

/** Centred wrapped labels with an optional marker ("Asc") on its own first line (base.py draw_labels). */
export function ChartLabels({
  labels,
  cx,
  cy,
  maxWidth,
  marker,
}: {
  labels: readonly string[];
  cx: number;
  cy: number;
  maxWidth: number;
  marker?: string | undefined;
}) {
  const lines = [...(marker ? [marker] : []), ...packLines(labels, maxWidth, LABEL_SIZE)];
  const lead = LABEL_SIZE + 2;
  const top = cy - ((lines.length - 1) * lead) / 2;
  return (
    <>
      {lines.map((line, i) => {
        const isMarker = Boolean(marker) && i === 0;
        return (
          <text
            key={`${String(i)}-${line}`}
            x={cx}
            y={top + i * lead}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={LABEL_SIZE}
            fontWeight={isMarker ? 700 : 500}
            fill={isMarker ? 'var(--primary)' : 'var(--foreground)'}
          >
            {line}
          </text>
        );
      })}
    </>
  );
}
