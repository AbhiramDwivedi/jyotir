import type { LagnaRow, PlanetRow } from '../../lib/report-model';
import { t } from '../../i18n';

/** Planet positions: sign, degree, nakshatra-pada, dignity, retrograde, combust, house. */
export function PlanetTable({
  rows,
  lagna,
}: {
  rows: readonly PlanetRow[];
  lagna?: LagnaRow | undefined;
}) {
  const showHouse = lagna !== undefined;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] border-collapse text-sm" data-testid="planet-table">
        <caption className="sr-only">{t('planets.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.planet')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.sign')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.degree')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.nakshatra')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.nakLord')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.dignity')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.retro')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.combust')}
            </th>
            {showHouse ? (
              <th scope="col" className="py-2 pr-3 font-medium">
                {t('planets.house')}
              </th>
            ) : null}
            {showHouse ? (
              <th scope="col" className="py-2 font-medium">
                {t('planets.rules')}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {lagna ? (
            <tr className="border-b border-border bg-secondary/50" data-graha="Lagna">
              <th scope="row" className="py-2 pr-3 text-left font-semibold">
                {t('planets.lagna')}
              </th>
              <td className="py-2 pr-3">{lagna.sign}</td>
              <td className="py-2 pr-3 tabular-nums">{lagna.degree}</td>
              <td className="py-2 pr-3">{lagna.nakshatra}</td>
              <td className="py-2 pr-3">—</td>
              <td className="py-2 pr-3">—</td>
              <td className="py-2 pr-3">—</td>
              <td className="py-2 pr-3">—</td>
              <td className="py-2 pr-3">1</td>
              <td className="py-2">—</td>
            </tr>
          ) : null}
          {rows.map((r) => (
            <tr key={r.graha} className="border-b border-border last:border-0" data-graha={r.graha}>
              <th scope="row" className="py-2 pr-3 text-left font-semibold">
                {r.graha}
              </th>
              <td className="py-2 pr-3">{r.sign}</td>
              <td className="py-2 pr-3 tabular-nums">{r.degree}</td>
              <td className="py-2 pr-3">{r.nakshatra}</td>
              <td className="py-2 pr-3">{r.nakshatraLord}</td>
              <td className="py-2 pr-3">{r.dignity}</td>
              <td className="py-2 pr-3">{r.retro ? t('planets.retroMark') : ''}</td>
              <td className="py-2 pr-3">{r.combust ? t('planets.combust') : ''}</td>
              {showHouse ? <td className="py-2 pr-3">{r.house}</td> : null}
              {showHouse ? <td className="py-2">{r.rules === '' ? '—' : r.rules}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
