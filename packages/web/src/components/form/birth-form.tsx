'use client';

import type { Diagnostic } from '@jyotir/predict/src/api';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState, type ReactNode, type SyntheticEvent } from 'react';
import {
  EMPTY_FORM,
  localToday,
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
  type Place,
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

type Pending =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'ambiguous'; share: ShareV1; diagnostic: Diagnostic }
  | { kind: 'failed'; message: string; debug: unknown };

/** Birth details form: validates on submit, checks fold/gap with the engine, then opens /report. */
export function BirthForm({
  search = defaultSearch,
  today,
  onShare,
}: {
  search?: PlaceSearch;
  /** Fixed "today" for tests; otherwise read from the browser clock after hydration. */
  today?: string;
  /** Test hook: called with the share payload instead of computing and navigating. */
  onShare?: (share: ShareV1) => void;
}) {
  const router = useRouter();
  const uid = useId();
  const id = (n: string): string => `${uid}-${n}`;
  const [s, setS] = useState<BirthFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<readonly Place[]>([]);
  const [pending, setPending] = useState<Pending>({ kind: 'idle' });
  const [maxDate, setMaxDate] = useState(today ?? '');

  useEffect(() => {
    if (today === undefined) setMaxDate(localToday());
  }, [today]);

  const set = <K extends keyof BirthFormState>(k: K, v: BirthFormState[K]): void => {
    setS((prev) => ({ ...prev, [k]: v }));
  };

  useEffect(() => {
    let live = true;
    if (s.place !== undefined && query === placeLabel(s.place)) {
      setResults([]);
      return;
    }
    void search.search(query, 8).then((r) => {
      if (live) setResults(r);
    });
    return () => {
      live = false;
    };
  }, [query, search, s.place]);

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
        message:
          e instanceof EngineCrash
            ? 'The calculation engine could not run in this browser. Please reload and try again.'
            : 'Something went wrong while calculating.',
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

  const choosePlace = (p: Place): void => {
    setS((prev) => ({ ...prev, place: p }));
    setQuery(placeLabel(p));
    setResults([]);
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
          Please correct{' '}
          {errorCount === 1
            ? 'the highlighted field'
            : `the ${String(errorCount)} highlighted fields`}
          .
        </Alert>
      ) : null}

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">Person</legend>
        <Field id={id('name')} label="Name (optional)" error={err('name')}>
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
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium" id={id('gender-label')}>
            Gender
          </span>
          <div
            role="radiogroup"
            aria-labelledby={id('gender-label')}
            className="flex flex-wrap gap-4"
          >
            {(
              [
                ['male', 'Male'],
                ['female', 'Female'],
                ['unspecified', 'Prefer not to say'],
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
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">Date and time</legend>
        <Field id={id('date')} label="Date of birth" error={err('date')}>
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
        <Field id={id('accuracy')} label="How accurate is the birth time?">
          <select
            id={id('accuracy')}
            className={selectClass}
            value={s.accuracy}
            onChange={(e) => {
              set('accuracy', e.target.value as BirthFormState['accuracy']);
            }}
          >
            <option value="exact">Exact (as recorded)</option>
            <option value="window">Approximate (plus or minus some minutes)</option>
            <option value="unknown">Time unknown</option>
          </select>
        </Field>
        {s.accuracy !== 'unknown' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={id('time')} label="Time of birth (local clock)" error={err('time')}>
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
              <Field id={id('plusMinus')} label="Plus or minus (minutes)" error={err('plusMinus')}>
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
          <p className="text-sm text-muted-foreground">
            Without a time there is no lagna or houses; the report shows what can be known for the
            whole day.
          </p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <legend className="px-1 font-serif text-lg font-semibold">Place of birth</legend>
        {s.placeMode === 'search' ? (
          <Field
            id={id('place')}
            label="Town or city"
            hint="Type a few letters and pick the place from the list."
            error={err('place')}
          >
            <Input
              id={id('place')}
              autoComplete="off"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls={id('place-list')}
              aria-autocomplete="list"
              value={query}
              aria-invalid={Boolean(err('place'))}
              aria-describedby={describedBy(id('place'), err('place'), true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setS((prev) => omit(prev, 'place'));
              }}
            />
            {results.length > 0 ? (
              <ul
                id={id('place-list')}
                role="listbox"
                aria-label="Matching places"
                className="flex flex-col overflow-hidden rounded-md border border-border bg-card"
              >
                {results.map((p) => (
                  <li
                    key={`${p.name}-${String(p.lat)}-${String(p.lon)}`}
                    role="option"
                    aria-selected={false}
                  >
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-base hover:bg-accent focus-visible:bg-accent"
                      onClick={() => {
                        choosePlace(p);
                      }}
                    >
                      {placeLabel(p)}
                      <span className="ml-2 text-sm text-muted-foreground">
                        {p.lat.toFixed(2)}, {p.lon.toFixed(2)} · {p.tz}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </Field>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={id('lat')} label="Latitude (north positive)" error={err('lat')}>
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
            <Field id={id('lon')} label="Longitude (east positive)" error={err('lon')}>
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
        )}
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={() => {
            setS((prev) => ({
              ...prev,
              placeMode: prev.placeMode === 'search' ? 'coords' : 'search',
              tzMode: prev.placeMode === 'search' && prev.tzMode === 'auto' ? 'iana' : prev.tzMode,
            }));
            setErrors({});
          }}
        >
          {s.placeMode === 'search' ? 'Enter coordinates instead' : 'Search for a place instead'}
        </Button>

        <Field
          id={id('tzMode')}
          label="Time zone"
          hint="Automatic uses the historical rules for the place. Use local mean time for old records kept in local time."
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
              <option value="auto">Automatic (from the place)</option>
            ) : null}
            <option value="iana">Time-zone name (e.g. Asia/Kolkata)</option>
            <option value="offset">Fixed UTC offset</option>
            <option value="lmt">Local mean time (LMT)</option>
          </select>
        </Field>
        {s.tzMode === 'iana' ? (
          <Field id={id('tz')} label="Time-zone name" error={err('tz')}>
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
          <Field id={id('offset')} label="UTC offset" error={err('offset')}>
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
          title="We could not calculate this chart"
          message={pending.message}
          debug={pending.debug}
        />
      ) : null}

      <Button type="submit" size="lg" disabled={pending.kind === 'busy'}>
        {pending.kind === 'busy' ? 'Calculating…' : 'Generate birth chart'}
      </Button>
      {pending.kind === 'busy' ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading the ephemeris and calculating…
        </p>
      ) : null}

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
