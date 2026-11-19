import { t } from '../../i18n';
import type { StrengthModel } from '../../lib/strength-model';
import { Alert } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

const vir = (n: number): string => n.toFixed(1);
const rup = (n: number): string => n.toFixed(2);

const TH = 'py-2 pr-3 font-medium';
const NUM = 'py-2 pr-3 tabular-nums';

function ShadbalaTable({ model }: { model: StrengthModel }) {
  const heads = [
    'sthana',
    'dig',
    'kala',
    'chesta',
    'naisargika',
    'drik',
    'rupas',
    'required',
    'ratio',
    'meets',
  ] as const;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm" data-testid="shadbala-table">
        <caption className="sr-only">{t('strength.shadbala.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className={TH}>
              {t('strength.graha')}
            </th>
            {heads.map((h) => (
              <th key={h} scope="col" className={`${TH} text-right`}>
                {t(`strength.col.${h}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.shadbala.map((r) => (
            <tr key={r.graha} className="border-b border-border" data-graha={r.graha}>
              <th scope="row" className="py-2 pr-3 text-left font-medium">
                {r.graha}
              </th>
              <td className={`${NUM} text-right`}>{vir(r.sthana)}</td>
              <td className={`${NUM} text-right`}>{vir(r.dig)}</td>
              <td className={`${NUM} text-right`}>{vir(r.kala)}</td>
              <td className={`${NUM} text-right`}>{vir(r.chesta)}</td>
              <td className={`${NUM} text-right`}>{vir(r.naisargika)}</td>
              <td className={`${NUM} text-right`}>{vir(r.drik)}</td>
              <td className={`${NUM} text-right font-medium`} data-cell="rupas">
                {rup(r.rupas)}
              </td>
              <td className={`${NUM} text-right`} data-cell="required">
                {r.required}
              </td>
              <td className={`${NUM} text-right`} data-cell="ratio">
                {rup(r.ratio)}
              </td>
              <td className="py-2 text-right" data-cell="meets">
                {r.meetsMinimum ? t('strength.yes') : t('strength.no')}
                {r.varies ? (
                  <>
                    {' '}
                    <Badge variant="warning" data-testid="shadbala-varies">
                      {t('strength.variesBadge')}
                    </Badge>
                  </>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SavTable({ model }: { model: StrengthModel }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm" data-testid="sav-table">
        <caption className="sr-only">{t('strength.sav.caption')}</caption>
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className={TH}>
              {t('strength.sav.sign')}
            </th>
            {model.sav.map((s) => (
              <th key={s.sign} scope="col" className={`${TH} text-right`}>
                {s.sign.slice(0, 3)}
              </th>
            ))}
            <th scope="col" className="py-2 text-right font-medium">
              {t('strength.total')}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border" data-row="house">
            <th scope="row" className="py-2 pr-3 text-left font-medium">
              {t('strength.sav.house')}
            </th>
            {model.sav.map((s) => (
              <td key={s.sign} className={`${NUM} text-right`}>
                {s.house}
              </td>
            ))}
            <td />
          </tr>
          <tr className="border-b border-border" data-row="sav">
            <th scope="row" className="py-2 pr-3 text-left font-medium">
              {t('strength.sav.points')}
            </th>
            {model.sav.map((s) => (
              <td key={s.sign} className={`${NUM} text-right font-medium`} data-sav={s.sign}>
                {s.points}
              </td>
            ))}
            <td className="py-2 text-right font-medium tabular-nums" data-testid="sav-total">
              {model.savTotal}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function BavTable({ model }: { model: StrengthModel }) {
  return (
    <details data-testid="bav-details">
      <summary className="cursor-pointer text-sm font-medium">{t('strength.bav.summary')}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm" data-testid="bav-table">
          <caption className="sr-only">{t('strength.bav.caption')}</caption>
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th scope="col" className={TH}>
                {t('strength.graha')}
              </th>
              {model.signAbbr.map((s) => (
                <th key={s} scope="col" className={`${TH} text-right`}>
                  {s}
                </th>
              ))}
              <th scope="col" className="py-2 text-right font-medium">
                {t('strength.total')}
              </th>
            </tr>
          </thead>
          <tbody>
            {model.bav.map((r) => (
              <tr key={r.graha} className="border-b border-border" data-bav={r.graha}>
                <th scope="row" className="py-2 pr-3 text-left font-medium">
                  {r.graha}
                </th>
                {r.points.map((p, i) => (
                  <td key={model.signAbbr[i]} className={`${NUM} text-right`}>
                    {p}
                  </td>
                ))}
                <td className="py-2 text-right font-medium tabular-nums" data-cell="bav-total">
                  {r.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * "Strength": Shadbala and Ashtakavarga. Both need a birth time; without one the card says so
 * instead of showing tables.
 */
export function StrengthSection({ model }: { model: StrengthModel | undefined }) {
  if (model === undefined) {
    return (
      <Card id="strength" className="scroll-mt-4" data-testid="strength">
        <CardHeader>
          <CardTitle as="h3">{t('strength.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm" data-testid="strength-time-unknown">
            {t('strength.timeUnknown')}
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card id="strength" className="scroll-mt-4" data-testid="strength">
      <CardHeader>
        <CardTitle as="h3">{t('strength.title')}</CardTitle>
        <CardDescription>{t('strength.note')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <section className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-semibold">{t('strength.shadbala.title')}</h4>
          <p className="text-sm text-muted-foreground" data-testid="shadbala-note">
            {t('strength.shadbala.note')}
          </p>
          {model.shadbalaVaries ? (
            <Alert tone="warning" data-testid="shadbala-varies-note">
              {t('strength.shadbala.varies')}
            </Alert>
          ) : null}
          <ShadbalaTable model={model} />
        </section>
        <section className="flex flex-col gap-2">
          <h4 className="font-serif text-lg font-semibold">{t('strength.sav.title')}</h4>
          <p className="text-sm text-muted-foreground">{t('strength.sav.note')}</p>
          {model.ashtakavargaVaries ? (
            <Alert tone="warning" data-testid="ashtakavarga-varies-note">
              {t('strength.ashtakavarga.varies')}
            </Alert>
          ) : null}
          <SavTable model={model} />
          <BavTable model={model} />
        </section>
      </CardContent>
    </Card>
  );
}
