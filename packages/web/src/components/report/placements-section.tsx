import type { PlacementReading, PlacementsReport } from '@jyotir/predict/src/api';
import { t } from '../../i18n';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

function Reading({ r }: { r: PlacementReading }) {
  return (
    <li className="flex flex-col gap-1 py-3" data-testid="placement-reading" data-placement={r.id}>
      <h5 className="font-semibold">{r.placement.text}</h5>
      <p className="text-sm">{r.text.text}</p>
      {(r.precedence ?? []).map((p) => (
        <p
          key={p.text}
          className="text-sm text-muted-foreground"
          data-testid="placement-precedence"
        >
          {p.text}
        </p>
      ))}
      <p className="text-xs text-muted-foreground" data-testid="placement-source">
        {t('yogas.source', { text: r.source.text, locator: r.source.locator })}
        {r.source.locatorChecked ? null : (
          <>
            {' '}
            <Badge variant="warning">{t('yogas.unverified')}</Badge>
          </>
        )}
      </p>
    </li>
  );
}

/**
 * "Your placements" (group D): what the texts read of each placement on its own, in the order
 * predict gives (panchang at birth, planets in signs, in houses, house rulers, then stri jataka
 * when the chart is marked a woman's). Each reading names its placement and its verse, as the
 * yogas do; the health note shows once when a reading speaks of health.
 */
export function PlacementsSection({ placements: p }: { placements: PlacementsReport }) {
  if (p.groups.length === 0) return null;
  return (
    <Card
      id="placements"
      aria-labelledby="placements-heading"
      className="print-section scroll-mt-4"
      data-testid="placements"
    >
      <CardHeader>
        <CardTitle as="h3" id="placements-heading">
          {p.title.text}
        </CardTitle>
        <CardDescription>{p.intro.text}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {p.timeNote || p.timeNeeded ? (
          <div
            className="flex flex-col gap-1 border-l-2 border-gold pl-3 text-sm"
            data-testid="placements-time-note"
          >
            {p.timeNote ? <p>{p.timeNote.text}</p> : null}
            {p.timeNeeded ? <p>{p.timeNeeded.text}</p> : null}
          </div>
        ) : null}
        {p.careNote ? (
          <p className="text-sm text-muted-foreground" data-testid="placements-care-note">
            {p.careNote.text}
          </p>
        ) : null}
        {p.groups.map((g) => (
          <section key={g.module} data-placement-group={g.module}>
            <h4 className="font-serif text-lg font-semibold">{g.title.text}</h4>
            <ul className="divide-y divide-border">
              {g.readings.map((r) => (
                <Reading key={r.id} r={r} />
              ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
