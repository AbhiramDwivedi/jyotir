'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { t } from '../../i18n';
import { rich } from '../../i18n/rich';
import { GEONAMES_URL } from '../../lib/site';
import { placeLabel, type Place, type PlaceSearch } from '../../lib/places';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';

/** Debounce for keystrokes before a shard lookup (shards are cached, so this is mostly UI calm). */
export const SEARCH_DEBOUNCE_MS = 180;
const LIMIT = 8;

type Status = 'idle' | 'searching' | 'done' | 'error';

/**
 * Place autocomplete (WAI-ARIA combobox with a listbox popup): debounced search, arrow keys
 * move the active option, Enter picks it, Escape closes. Each option shows
 * "name, state, country" and the time zone. Devanagari input works (the search normalises it).
 */
export function PlaceCombobox({
  id,
  search,
  value,
  onChoose,
  onClear,
  invalid,
  describedBy,
  onWantCoords,
}: {
  id: string;
  search: PlaceSearch;
  value: Place | undefined;
  onChoose: (p: Place) => void;
  onClear: () => void;
  invalid: boolean;
  describedBy?: string | undefined;
  onWantCoords: () => void;
}) {
  const [query, setQuery] = useState(value ? placeLabel(value) : '');
  const [results, setResults] = useState<readonly Place[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const seq = useRef(0);
  const listId = `${id}-list`;

  useEffect(() => {
    if (value !== undefined) setQuery(placeLabel(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    const n = ++seq.current;
    setStatus('searching');
    const timer = setTimeout(() => {
      search.search(q, LIMIT).then(
        (r) => {
          if (n !== seq.current) return;
          setResults(r);
          setActive(-1);
          setStatus('done');
        },
        () => {
          if (n !== seq.current) return;
          setResults([]);
          setStatus('error');
        },
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [query, open, search]);

  const choose = (p: Place): void => {
    seq.current++;
    onChoose(p);
    setQuery(placeLabel(p));
    setResults([]);
    setOpen(false);
    setStatus('idle');
  };

  const showList = open && results.length > 0;

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (results.length > 0) setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === 'Enter') {
      const p = showList ? results[active] : undefined;
      if (p !== undefined) {
        e.preventDefault();
        choose(p);
      }
    } else if (e.key === 'Escape') {
      if (showList) e.preventDefault();
      setOpen(false);
    }
  };

  const optionId = (i: number): string => `${id}-opt-${String(i)}`;

  return (
    <div className="relative flex flex-col gap-1.5">
      <Input
        id={id}
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        value={query}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (value !== undefined) onClear();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          // let a pointer click on an option land first
          setTimeout(() => {
            setOpen(false);
          }, 150);
        }}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label={t('place.listLabel')}
        hidden={!showList}
        className="flex max-h-80 flex-col overflow-auto rounded-md border border-border bg-card shadow-sm"
      >
        {results.map((p, i) => (
          <li
            key={`${p.name}-${String(p.lat)}-${String(p.lon)}`}
            id={optionId(i)}
            role="option"
            aria-selected={i === active}
            className={cn(
              'flex cursor-pointer flex-col px-3 py-2 text-left text-base',
              i === active ? 'bg-accent' : 'hover:bg-accent',
            )}
            onMouseDown={(e) => {
              e.preventDefault();
            }}
            onClick={() => {
              choose(p);
            }}
          >
            <span>
              {placeLabel(p)}
              {p.alias !== undefined ? (
                <span className="text-sm text-muted-foreground">
                  {' '}
                  {t('place.alias', { alias: p.alias })}
                </span>
              ) : null}
            </span>
            <span className="text-sm text-muted-foreground">
              {t('place.optionDetail', { tz: p.tz, lat: p.lat.toFixed(2), lon: p.lon.toFixed(2) })}
            </span>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="text-sm text-muted-foreground" data-testid="place-status">
        {status === 'searching' ? t('place.searching') : null}
        {status === 'error' ? t('place.unavailable') : null}
        {status === 'done' && results.length === 0 ? t('place.noMatch') : null}
        {status === 'done' && results.length > 0 && open
          ? t('place.count', { n: results.length })
          : null}
      </p>
      {showList ? (
        <p className="text-xs text-muted-foreground">
          {rich('place.credit', {
            geo: (x) => (
              <a href={GEONAMES_URL} className="underline">
                {x}
              </a>
            ),
          })}
        </p>
      ) : null}
      {status === 'error' || (status === 'done' && results.length === 0) ? (
        <button
          type="button"
          className="self-start text-sm text-primary underline underline-offset-4"
          onClick={onWantCoords}
        >
          {t('place.notFoundCoords')}
        </button>
      ) : null}
    </div>
  );
}
