import { useId } from 'react';
import type { ChartModel } from '../../lib/report-model';
import { signName } from '../../lib/report-model';
import type { SignIndex } from '@jyotir/predict/src/api';
import { northHouseSign } from './geometry';
import { NorthChart } from './north-chart';
import { SouthChart } from './south-chart';

export type ChartStyle = 'north' | 'south';

const VARGA_TITLE = { D1: 'D1 Rasi', D9: 'D9 Navamsa', D10: 'D10 Dasamsa' } as const;

/**
 * One divisional chart as an accessible figure: the SVG (role=img with a summary label) and a
 * visually hidden table of the same placements. Without a lagna (unknown birth time) the North
 * chart counts houses from the Moon's sign and says so.
 */
export function ChartView({
  model,
  style,
  moonSign,
}: {
  model: ChartModel;
  style: ChartStyle;
  moonSign: SignIndex;
}) {
  const id = useId();
  const title = VARGA_TITLE[model.varga];
  const hasLagna = model.lagnaSign !== undefined;
  const firstSign = model.lagnaSign ?? moonSign;
  const marker = hasLagna ? 'Asc' : undefined;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const sign = northHouseSign(firstSign, i + 1) as SignIndex;
    return { house: i + 1, sign, grahas: model.grahasBySign[sign] ?? [] };
  });
  const summary =
    `${title} chart, ${style === 'north' ? 'North' : 'South'} Indian style. ` +
    (hasLagna ? `Lagna ${signName(firstSign)}. ` : 'Lagna unknown. ') +
    rows
      .filter((r) => r.grahas.length > 0)
      .map((r) => `${signName(r.sign)}: ${r.grahas.join(', ')}`)
      .join('; ') +
    '.';
  const Chart = style === 'north' ? NorthChart : SouthChart;
  return (
    <figure className="flex flex-col gap-2" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="text-center font-serif text-base font-semibold">
        {title}
        {!hasLagna && style === 'north' ? (
          <span className="block text-sm font-normal text-muted-foreground">
            Houses counted from the Moon (birth time unknown)
          </span>
        ) : null}
      </figcaption>
      <div className="mx-auto w-full max-w-[420px] min-w-[280px]">
        <Chart
          firstSign={firstSign}
          marker={marker}
          placements={model.placements}
          label={summary}
        />
      </div>
      <table className="sr-only">
        <caption>{title} placements</caption>
        <thead>
          <tr>
            <th scope="col">{hasLagna ? 'House' : 'From Moon'}</th>
            <th scope="col">Sign</th>
            <th scope="col">Planets</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.house}>
              <td>{r.house === 1 && hasLagna ? '1 (Lagna)' : r.house}</td>
              <td>{signName(r.sign)}</td>
              <td>{r.grahas.join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
