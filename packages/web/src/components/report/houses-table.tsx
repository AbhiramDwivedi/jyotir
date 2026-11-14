import type { HouseRow } from '../../lib/report-model';
import { t } from '../../i18n';

const list = (xs: readonly string[]): string => (xs.length > 0 ? xs.join(', ') : t('houses.none'));

/** The twelve houses: sign, lord, where the lord sits, occupants and the grahas aspecting. */
export function HousesTable({ rows }: { rows: readonly HouseRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm" data-testid="houses-table">
        <caption className="sr-only">{t('houses.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('houses.house')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('planets.sign')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('houses.lord')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('houses.lordIn')}
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              {t('houses.occupants')}
            </th>
            <th scope="col" className="py-2 font-medium">
              {t('houses.aspects')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.num} className="border-b border-border last:border-0" data-house={r.num}>
              <th scope="row" className="py-2 pr-3 text-left font-semibold">
                {r.num}
              </th>
              <td className="py-2 pr-3">{r.sign}</td>
              <td className="py-2 pr-3">{r.lord}</td>
              <td className="py-2 pr-3">
                {t('houses.lordInValue', { sign: r.lordIn.sign, house: r.lordIn.house })}
              </td>
              <td className="py-2 pr-3">{list(r.occupants)}</td>
              <td className="py-2">{list(r.aspectedBy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
