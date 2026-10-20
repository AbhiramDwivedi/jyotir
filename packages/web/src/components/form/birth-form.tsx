'use client';

import type { Diagnostic } from '@jyotir/predict/src/api';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useState, type ReactNode, type SyntheticEvent } from 'react';
import { t } from '../../i18n';
import {
  EMPTY_FORM,
  localToday,
  parseCoord,
  validateForm,
  type BirthFormState,
  type FieldName,
  type FormErrors,
  type TzMode,
} from '../../lib/birth-form';
import { EngineCrash, engineClient } from '../../lib/engine-client';
import { friendlyError } from '../../lib/friendly';
import {
  placeLabel,
  placeSearch as defaultSearch,
  type NearestPlace,
  type PlaceSearch,
} from '../../lib/places';
import { encodeShare, toBirthInput, type ShareV1 } from '../../lib/share-link';
import { AmbiguityDialog, ambiguityOf } from '../report/ambiguity-dialog';
import { EngineError } from '../report/engine-error';
import { omit } from '../../lib/utils';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { PlaceCombobox } from './place-combobox';

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: boolean): string | undefined =>
  [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;

const selectClass =
  'h-10 w-full rounded-md border border-input bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-ring';

/** Nearest known town for typed coordinates, to suggest its time zone (debounced). */
function useNearest(search: PlaceSearch, s: BirthFormState): NearestPlace | undefined | 'none' {
  const [hit, setHit] = useState<NearestPlace | undefined | 'none'>(undefined);
  const lat = s.placeMode === 'coords' ? parseCoord(s.lat, 'lat') : undefined;
  const lon = s.placeMode === 'coords' ? parseCoord(s.lon, 'lon') : undefined;
  useEffect(() => {
    if (lat === undefined || lon === undefined) {
      setHit(undefined);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      search.nearest(lat, lon).then(
        (h) => {
          if (live) setHit(h ?? 'none');
        },
        () => {
          if (live) setHit(undefined);
        },
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [search, lat, lon]);
  return hit;
}

type Pending =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'ambiguous'; share: ShareV1; diagnostic: Diagnostic }
  | { kind: 'failed'; message: string; debug: unknown };

/**
 * Birth details form: validates on submit, checks fold/gap with the engine, then opens /report.
 * With `onShare` (compatibility page, tests) it hands the validated payload over instead.
 */
export function BirthForm({
  search: searchProp,
  today,
  onShare,
  submitLabel,
}: {
  search?: PlaceSearch;
  /** Fixed "today" for tests; otherwise read from the browser clock after hydration. */
  today?: string;
  /** Called with the share payload instead of computing and navigating. */
  onShare?: (share: ShareV1) => void;
  submitLabel?: string;
}) {
  const router = useRouter();
  const search = useMemo(() => searchProp ?? defaultSearch(), [searchProp]);
  const uid = useId();
  const id = (n: string): string => `${uid}-${n}`;
  const [s, setS] = useState<BirthFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [pending, setPending] = useState<Pending>({ kind: 'idle' });
  const [maxDate, setMaxDate] = useState(today ?? '');
  const nearest = useNearest(search, s);

  useEffect(() => {
    if (today === undefined) setMaxDate(localToday());
  }, [today]);

  const set = <K extends keyof BirthFormState>(k: K, v: BirthFormState[K]): void => {
    setS((prev) => ({ ...prev, [k]: v }));
  };

  const err = (f: FieldName): string | undefined => errors[f];

  const finish = async (share: ShareV1): Promise<void> => {
    if (onShare) {
      onShare(share);
      return;
    }
    setPending({ kind: 'busy' });
    try {
      const r = await engineClient().facts(toBirthInput(share));
      if (!r.ok) {
        const amb = ambiguityOf(r.diagnostics);
        if (amb && share.ambiguityChoice === undefined) {
          setPending({ kind: 'ambiguous', share, diagnostic: amb });
          return;
        }
        setPending({
          kind: 'failed',
          message: friendlyError(r.diagnostics[0]),
          debug: { input: share, diagnostics: r.diagnostics },
        });
        return;
      }
      router.push(`/report/${await encodeShare(share)}`);
    } catch (e) {
      setPending({
        kind: 'failed',
        message: e instanceof EngineCrash ? t('engine.crashShort') : t('engine.unexpected'),
        debug: { input: share, error: String(e) },
      });
    }
  };

  const onSubmit = (e: SyntheticEvent): void => {
    e.preventDefault();
    const r = validateForm(s, today ?? localToday());
    if (!r.ok) {
      setErrors(r.errors);
      const first = Object.keys(r.errors)[0];
      if (first) document.getElementById(id(first))?.focus();
      return;
    }
    setErrors({});
    void finish(r.share);
  };

  const toCoords = (): void => {
    setS((prev) => ({
      ...prev,
      placeMode: 'coords',
      tzMode: prev.tzMode === 'auto' ? 'iana' : prev.tzMode,
    }));
    setErrors({});
  };

  const errorCount = Object.keys(errors).length;

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-6"
      aria-busy={pending.kind === 'busy'}
    >
      {errorCount > 0 ? (
        <Alert tone="error">
          {errorCount === 1 ? t('form.fixOne') : t('form.fixMany', { n: errorCount })}
        </Alert>
      ) : null}

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">{t('form.person')}</legend>
        <Field id={id('name')} label={t('form.name')} error={err('name')}>
          <Input
            id={id('name')}
            autoComplete="off"
            value={s.name}
            aria-invalid={Boolean(err('name'))}
            aria-describedby={describedBy(id('name'), err('name'))}
            onChange={(e) => {
              set('name', e.target.value);
            }}
          />
        </Field>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{t('form.gender')}</legend>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['male', t('form.gender.male')],
                ['female', t('form.gender.female')],
                ['unspecified', t('form.gender.unspecified')],
              ] as const
            ).map(([v, l]) => (
              <label key={v} className="flex items-center gap-2 text-base">
                <input
                  type="radio"
                  name={id('gender')}
                  value={v}
                  checked={s.gender === v}
                  onChange={() => {
                    set('gender', v);
                  }}
                  className="size-4 accent-primary"
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">{t('form.dateTime')}</legend>
        <Field id={id('date')} label={t('form.date')} error={err('date')}>
          <Input
            id={id('date')}
            type="date"
            min="1800-01-01"
            max={maxDate || undefined}
            value={s.date}
            aria-invalid={Boolean(err('date'))}
            aria-describedby={describedBy(id('date'), err('date'))}
            onChange={(e) => {
              set('date', e.target.value);
            }}
          />
        </Field>
        <Field id={id('accuracy')} label={t('form.accuracy')}>
          <select
            id={id('accuracy')}
            className={selectClass}
            value={s.accuracy}
            onChange={(e) => {
              set('accuracy', e.target.value as BirthFormState['accuracy']);
            }}
          >
            <option value="exact">{t('form.accuracy.exact')}</option>
            <option value="window">{t('form.accuracy.window')}</option>
            <option value="unknown">{t('form.accuracy.unknown')}</option>
          </select>
        </Field>
        {s.accuracy !== 'unknown' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={id('time')} label={t('form.time')} error={err('time')}>
              <Input
                id={id('time')}
                type="time"
                step={60}
                value={s.time}
                aria-invalid={Boolean(err('time'))}
                aria-describedby={describedBy(id('time'), err('time'))}
                onChange={(e) => {
                  set('time', e.target.value);
                }}
              />
            </Field>
            {s.accuracy === 'window' ? (
              <Field id={id('plusMinus')} label={t('form.plusMinus')} error={err('plusMinus')}>
                <Input
                  id={id('plusMinus')}
                  inputMode="numeric"
                  value={s.plusMinus}
                  aria-invalid={Boolean(err('plusMinus'))}
                  aria-describedby={describedBy(id('plusMinus'), err('plusMinus'))}
                  onChange={(e) => {
                    set('plusMinus', e.target.value);
                  }}
                />
              </Field>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('form.unknownTimeNote')}</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">{t('form.place')}</legend>
        {s.placeMode === 'search' ? (
          <Field
            id={id('place')}
            label={t('form.town')}
            hint={t('form.town.hint')}
            error={err('place')}
          >
            <PlaceCombobox
              id={id('place')}
              search={search}
              value={s.place}
              invalid={Boolean(err('place'))}
              describedBy={describedBy(id('place'), err('place'), true)}
              onChoose={(p) => {
                setS((prev) => ({ ...prev, place: p }));
              }}
              onClear={() => {
                setS((prev) => omit(prev, 'place'));
              }}
              onWantCoords={toCoords}
            />
          </Field>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={id('lat')} label={t('form.lat')} error={err('lat')}>
                <Input
                  id={id('lat')}
                  inputMode="decimal"
                  placeholder="25.45"
                  value={s.lat}
                  aria-invalid={Boolean(err('lat'))}
                  aria-describedby={describedBy(id('lat'), err('lat'))}
                  onChange={(e) => {
                    set('lat', e.target.value);
                  }}
                />
              </Field>
              <Field id={id('lon')} label={t('form.lon')} error={err('lon')}>
                <Input
                  id={id('lon')}
                  inputMode="decimal"
                  placeholder="81.85"
                  value={s.lon}
                  aria-invalid={Boolean(err('lon'))}
                  aria-describedby={describedBy(id('lon'), err('lon'))}
                  onChange={(e) => {
                    set('lon', e.target.value);
                  }}
                />
              </Field>
            </div>
            <div aria-live="polite" data-testid="nearest-place">
              {nearest === 'none' ? (
                <p className="text-sm text-muted-foreground">{t('form.nearest.none')}</p>
              ) : nearest !== undefined ? (
                <div className="flex flex-col gap-2 rounded-lg border border-border bg-secondary p-3 text-sm">
                  <p>
                    {t('form.nearest', {
                      place: placeLabel(nearest),
                      km: Math.round(nearest.distanceKm),
                      tz: nearest.tz,
                    })}
                  </p>
                  <p className="text-muted-foreground">{t('form.nearest.caution')}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="self-start"
                    onClick={() => {
                      setS((prev) => ({ ...prev, tzMode: 'iana', tz: nearest.tz }));
                    }}
                  >
                    {t('form.nearest.use', { tz: nearest.tz })}
                  </Button>
                </div>
              ) : null}
            </div>
          </>
        )}
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={() => {
            if (s.placeMode === 'search') toCoords();
            else {
              setS((prev) => ({ ...prev, placeMode: 'search' }));
              setErrors({});
            }
          }}
        >
          {s.placeMode === 'search' ? t('form.toCoords') : t('form.toSearch')}
        </Button>

        <Field
          id={id('tzMode')}
          label={t('form.tzMode')}
          hint={t('form.tzMode.hint')}
          error={err('tz')}
        >
          <select
            id={id('tzMode')}
            className={selectClass}
            value={s.tzMode}
            aria-describedby={describedBy(id('tzMode'), err('tz'), true)}
            onChange={(e) => {
              set('tzMode', e.target.value as TzMode);
            }}
          >
            {s.placeMode === 'search' ? (
              <option value="auto">{t('form.tzMode.auto')}</option>
            ) : null}
            <option value="iana">{t('form.tzMode.iana')}</option>
            <option value="offset">{t('form.tzMode.offset')}</option>
            <option value="lmt">{t('form.tzMode.lmt')}</option>
          </select>
        </Field>
        {s.tzMode === 'iana' ? (
          <Field id={id('tz')} label={t('form.tz')} error={err('tz')}>
            <Input
              id={id('tz')}
              placeholder="Asia/Kolkata"
              value={s.tz}
              aria-invalid={Boolean(err('tz'))}
              aria-describedby={describedBy(id('tz'), err('tz'))}
              onChange={(e) => {
                set('tz', e.target.value);
              }}
            />
          </Field>
        ) : null}
        {s.tzMode === 'offset' ? (
          <Field id={id('offset')} label={t('form.offset')} error={err('offset')}>
            <Input
              id={id('offset')}
              placeholder="+05:30"
              value={s.offset}
              aria-invalid={Boolean(err('offset'))}
              aria-describedby={describedBy(id('offset'), err('offset'))}
              onChange={(e) => {
                set('offset', e.target.value);
              }}
            />
          </Field>
        ) : null}
      </fieldset>

      {pending.kind === 'failed' ? (
        <EngineError
          title={t('engine.failedTitle')}
          message={pending.message}
          debug={pending.debug}
        />
      ) : null}

      <Button type="submit" size="lg" disabled={pending.kind === 'busy'}>
        {pending.kind === 'busy' ? t('form.calculating') : (submitLabel ?? t('form.submit'))}
      </Button>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
        {pending.kind === 'busy' ? t('form.loadingEphemeris') : null}
      </p>

      {pending.kind === 'ambiguous' ? (
        <AmbiguityDialog
          diagnostic={pending.diagnostic}
          onCancel={() => {
            setPending({ kind: 'idle' });
          }}
          onChoose={(choice) => {
            void finish({ ...pending.share, ambiguityChoice: choice });
          }}
        />
      ) : null}
    </form>
  );
}
