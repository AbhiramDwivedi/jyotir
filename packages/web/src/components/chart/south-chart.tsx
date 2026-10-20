import { SIGN_ABBR } from '../../lib/report-model';
import { ChartLabels } from './chart-labels';
import { SOUTH_CELLS } from './geometry';
import type { SvgChartProps } from './north-chart';
import { t } from '../../i18n';

const S = 300;
const W = S / 4;

/** South Indian grid (south.py): fixed signs, Pisces top-left, clockwise; the lagna cell is marked. */
export function SouthChart({ firstSign, marker, placements, label }: SvgChartProps) {
  return (
    <svg
      viewBox={`0 0 ${String(S)} ${String(S)}`}
      role="img"
      aria-label={label}
      className="h-auto w-full"
      data-chart-style="south"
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
      {SOUTH_CELLS.map(({ row, col, sign }) => {
        const x = col * W;
        const y = row * W;
        const isLagna = marker !== undefined && sign === firstSign;
        return (
          <g key={sign} data-sign={sign}>
            <rect
              x={x}
              y={y}
              width={W}
              height={W}
              fill="none"
              stroke="var(--chart-line)"
              strokeWidth={1.4}
            />
            <text
              x={x + 5}
              y={y + 15}
              fontSize={13}
              fontWeight={700}
              fill={isLagna ? 'var(--primary)' : 'var(--muted-foreground)'}
            >
              {SIGN_ABBR[sign]}
            </text>
            {isLagna ? (
              <line
                x1={x + W - 20}
                y1={y}
                x2={x + W}
                y2={y + 20}
                stroke="var(--primary)"
                strokeWidth={1.8}
              />
            ) : null}
            <ChartLabels
              labels={placements[sign] ?? []}
              cx={x + W / 2}
              cy={y + W / 2 + 6}
              maxWidth={W - 6}
              marker={isLagna ? marker : undefined}
            />
          </g>
        );
      })}
      <text
        x={S / 2}
        y={S / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={13}
        fill="var(--muted-foreground)"
      >
        {t('chart.south')}
      </text>
    </svg>
  );
}
