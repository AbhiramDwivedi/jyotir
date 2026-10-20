import { ChartLabels } from './chart-labels';
import { NORTH_HOUSES, northHouseSign } from './geometry';

const S = 300;
const X = (x: number): number => x * S;
const Y = (y: number): number => (1 - y) * S; // the geometry is y-up

export interface SvgChartProps {
  /** Sign index shown as house 1 (the lagna; the Moon sign when the lagna is unknown). */
  readonly firstSign: number;
  /** Marks house 1 / the lagna cell ("Asc"); absent when house 1 is not the lagna. */
  readonly marker?: string | undefined;
  readonly placements: Readonly<Partial<Record<number, readonly string[]>>>;
  readonly label: string;
}

/** North Indian diamond (north.py): fixed houses, signs rotate with the lagna. */
export function NorthChart({ firstSign, marker, placements, label }: SvgChartProps) {
  return (
    <svg
      viewBox={`0 0 ${String(S)} ${String(S)}`}
      role="img"
      aria-label={label}
      className="h-auto w-full"
      data-chart-style="north"
    >
      <rect
        x={0}
        y={0}
        width={S}
        height={S}
        fill="var(--chart-paper)"
        stroke="var(--chart-line)"
        strokeWidth={2}
      />
      <line x1={0} y1={S} x2={S} y2={0} stroke="var(--chart-line)" strokeWidth={1.4} />
      <line x1={0} y1={0} x2={S} y2={S} stroke="var(--chart-line)" strokeWidth={1.4} />
      <polygon
        points={`${String(S / 2)},0 0,${String(S / 2)} ${String(S / 2)},${String(S)} ${String(S)},${String(S / 2)}`}
        fill="none"
        stroke="var(--chart-line)"
        strokeWidth={1.4}
      />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((house) => {
        const h = NORTH_HOUSES[house];
        if (h === undefined) return null;
        const sign = northHouseSign(firstSign, house);
        const isFirst = house === 1;
        return (
          <g key={house} data-house={house} data-sign={sign}>
            <text
              x={X(h.number[0])}
              y={Y(h.number[1])}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={13}
              fontWeight={700}
              fill={isFirst && marker ? 'var(--primary)' : 'var(--muted-foreground)'}
            >
              {sign + 1}
            </text>
            <ChartLabels
              labels={placements[sign] ?? []}
              cx={X(h.text[0])}
              cy={Y(h.text[1])}
              maxWidth={h.maxWidth * S}
              marker={isFirst ? marker : undefined}
            />
          </g>
        );
      })}
    </svg>
  );
}
