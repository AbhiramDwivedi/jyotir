import { t } from '../../i18n';
import type { BphsModel } from '../../lib/bphs-model';
import { Alert } from '../ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

const TH = 'py-2 pr-3 font-medium';
const NUM = 'py-2 pr-3 tabular-nums';

function VargaTable({ model }: { model: BphsModel }) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full min-w-[760px] border-collapse text-sm"
        data-testid="shodashavarga-table"
      >
        <caption className="sr-only">{t('bphs.vargas.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className={TH}>
              {t('bphs.point')}
            </th>
            {model.vargas.map((v) => (
              <th key={v} scope="col" className={TH}>
                {v}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.vargaRows.map((r) => (
            <tr key={r.point} className="border-b border-border" data-point={r.point}>
              <th scope="row" className="py-2 pr-3 text-left font-medium">
                {r.point === 'Lagna' ? t('bphs.lagna') : r.point}
              </th>
              {r.signs.map((s, i) => (
                <td key={model.vargas[i]} className="py-2 pr-3">
                  {s}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VimshopakaTable({ model }: { model: BphsModel }) {
  const schemes = model.vimshopaka[0]?.totals.map((x) => x.scheme) ?? [];
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full min-w-[560px] border-collapse text-sm"
        data-testid="vimshopaka-table"
      >
        <caption className="sr-only">{t('bphs.vimshopaka.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className={TH}>
              {t('strength.graha')}
            </th>
            {schemes.map((s) => (
              <th key={s} scope="col" className={`${TH} text-right`}>
                {t(`bphs.scheme.${s}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.vimshopaka.map((r) => (
            <tr key={r.graha} className="border-b border-border" data-graha={r.graha}>
              <th scope="row" className="py-2 pr-3 text-left font-medium">
                {r.graha}
              </th>
              {r.totals.map((x) => (
                <td key={x.scheme} className={`${NUM} text-right`} data-scheme={x.scheme}>
                  {x.total.toFixed(1)} ({t(`bphs.grade.${x.grade}`)})
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BhavaTable({ rows }: { rows: NonNullable<BphsModel['bhavas']> }) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full min-w-[640px] border-collapse text-sm"
        data-testid="bhava-bala-table"
      >
        <caption className="sr-only">{t('bphs.bhava.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className={TH}>
              {t('bphs.bhava.col')}
            </th>
            {rows.map((r) => (
              <th key={r.bhava} scope="col" className={`${TH} text-right`}>
                {r.bhava}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <th scope="row" className="py-2 pr-3 text-left font-medium">
              {t('strength.sav.sign')}
            </th>
            {rows.map((r) => (
              <td key={r.bhava} className="py-2 pr-3 text-right">
                {r.sign.slice(0, 3)}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <th scope="row" className="py-2 pr-3 text-left font-medium">
              {t('strength.col.rupas')}
            </th>
            {rows.map((r) => (
              <td key={r.bhava} className={`${NUM} text-right`} data-bhava={r.bhava}>
                {r.rupas.toFixed(2)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * "Divisional charts and Jaimini": the sixteen varga signs, Vimshopaka, chara karakas with the
 * arudha lagna and upapada, and (time known) bhava bala, the special lagnas and Gulika/Mandi.
 */
export function BphsSection({ model }: { model: BphsModel }) {
  return (
    <Card id="bphs" className="scroll-mt-4" data-testid="bphs">
      <CardHeader>
        <CardTitle as="h3">{t('bphs.title')}</CardTitle>
        <CardDescription>{t('bphs.note')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {model.varies ? (
          <Alert tone="warning" data-testid="bphs-varies-note">
            {t('bphs.varies')}
          </Alert>
        ) : null}
        <section className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-semibold">{t('bphs.vargas.title')}</h4>
          <VargaTable model={model} />
        </section>
        <section className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-semibold">{t('bphs.vimshopaka.title')}</h4>
          <p className="text-sm text-muted-foreground">{t('bphs.vimshopaka.note')}</p>
          <VimshopakaTable model={model} />
        </section>
        <section className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-semibold">{t('bphs.karakas.title')}</h4>
          <ul className="text-sm" data-testid="chara-karakas">
            {model.karakas.map((k) => (
              <li key={k.role} data-role={k.role}>
                {t(`bphs.role.${k.role}`)}: <strong>{k.grahas.join(', ')}</strong>
              </li>
            ))}
          </ul>
          <p className="text-sm" data-testid="jaimini-signs">
            {t('bphs.karakamsha', { sign: model.karakamsha })}
            {model.al !== undefined && model.ul !== undefined
              ? ` ${t('bphs.arudha', { al: model.al, ul: model.ul })}`
              : null}
          </p>
        </section>
        {model.bhavas !== undefined ? (
          <section className="flex flex-col gap-2">
            <h4 className="font-serif text-lg font-semibold">{t('bphs.bhava.title')}</h4>
            <p className="text-sm text-muted-foreground">{t('bphs.bhava.note')}</p>
            <BhavaTable rows={model.bhavas} />
          </section>
        ) : (
          <p className="text-sm" data-testid="bphs-time-unknown">
            {t('bphs.timeUnknown')}
          </p>
        )}
        {model.points !== undefined ? (
          <section className="flex flex-col gap-2">
            <h4 className="font-serif text-lg font-semibold">{t('bphs.points.title')}</h4>
            <ul className="text-sm" data-testid="special-points">
              {model.points.map((p) => (
                <li key={p.key}>
                  {t(`bphs.points.${p.key}`)}: <strong>{p.position}</strong>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}
