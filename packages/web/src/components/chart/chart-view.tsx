import { useId } from 'react';
import type { ChartModel } from '../../lib/report-model';
import { signName } from '../../lib/report-model';
import type { SignIndex } from '@jyotir/predict/src/api';
import { northHouseSign } from './geometry';
import { NorthChart } from './north-chart';
import { SouthChart } from './south-chart';
import { t } from '../../i18n';

export type ChartStyle = 'north' | 'south';

const VARGA_TITLE = {
  D1: 'chart.D1',
  D7: 'chart.D7',
  D9: 'chart.D9',
  D10: 'chart.D10',
} as const;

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
  const title = t(VARGA_TITLE[model.varga]);
  const hasLagna = model.lagnaSign !== undefined;
  const firstSign = model.lagnaSign ?? moonSign;
  const marker = hasLagna ? t('chart.asc') : undefined;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const sign = northHouseSign(firstSign, i + 1) as SignIndex;
    return { house: i + 1, sign, grahas: model.grahasBySign[sign] ?? [] };
  });
  const summary = t('chart.summary', {
    title,
    style: style === 'north' ? t('chart.north') : t('chart.south'),
    lagna: hasLagna
      ? t('chart.summaryLagna', { sign: signName(firstSign) })
      : t('chart.lagnaUnknown'),
    placements: rows
      .filter((r) => r.grahas.length > 0)
      .map((r) => `${signName(r.sign)}: ${r.grahas.join(', ')}`)
      .join('; '),
  });
  const Chart = style === 'north' ? NorthChart : SouthChart;
  return (
    <figure className="flex flex-col gap-2" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="text-center font-serif text-base font-semibold">
        {title}
        {!hasLagna && style === 'north' ? (
          <span className="block text-sm font-normal text-muted-foreground">
            {t('chart.fromMoon')}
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
      {/* A table ignores sr-only's 1px box, so the wrapper is the hidden one (no phone scroll). */}
      <div className="sr-only">
        <table>
          <caption>{t('chart.placements', { title })}</caption>
          <thead>
            <tr>
              <th scope="col">{hasLagna ? t('chart.house') : t('chart.fromMoonCol')}</th>
              <th scope="col">{t('chart.sign')}</th>
              <th scope="col">{t('chart.planets')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.house}>
                <td>{r.house === 1 && hasLagna ? t('chart.house1') : r.house}</td>
                <td>{signName(r.sign)}</td>
                <td>{r.grahas.join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
