/**
 * Tool arguments in, the engine's BirthInput out. The person's birth details arrive in one
 * tool call, are used for that call only and are never stored or logged (ADR 0033).
 */
import type { PlaceSearch } from '@jyotir/places';
import type { AyanamsaName, BirthInput, FactsOptions } from '@jyotir/predict/src/api';
import { DateInputError, localDay, parseDate, parseTime, type DateOrder } from './dates.js';

/** The birth fields every chart tool takes, as JSON Schema properties. */
export const BIRTH_PROPERTIES = {
  date: {
    type: 'string',
    description:
      'Date of birth in the local calendar of the birth place. YYYY-MM-DD is best; 15/09/1982, 09/15/1982 and 15 Sep 1982 are read too. A numeric date whose first two parts could both be a month (05/06/1990) needs date_order.',
  },
  date_order: {
    type: 'string',
    enum: ['DMY', 'MDY'],
    description:
      'Only for a numeric date such as 05/06/1990: DMY when the day comes first (5 June), MDY when the month does (May 6). Ask the person rather than guess.',
  },
  time: {
    type: 'string',
    description:
      'Local clock time of birth: HH:MM 24-hour (14:30), or 12-hour with AM or PM (2:30 PM). Leave out when the time is not known.',
  },
  time_accuracy: {
    type: 'string',
    enum: ['exact', 'approximate', 'unknown'],
    description:
      'How sure the person is of the time. Defaults to exact when a time is given, unknown otherwise.',
  },
  time_plus_minus_minutes: {
    type: 'integer',
    minimum: 1,
    maximum: 720,
    description: 'For an approximate time: how many minutes either side it may be. Default 30.',
  },
  place: {
    type: 'string',
    description:
      'Birth town or city, optionally with state and country, e.g. "Pune, Maharashtra, India". Not needed when latitude and longitude are given.',
  },
  latitude: { type: 'number', minimum: -90, maximum: 90, description: 'North positive.' },
  longitude: { type: 'number', minimum: -180, maximum: 180, description: 'East positive.' },
  timezone: {
    type: 'string',
    description:
      'IANA time zone such as "Asia/Kolkata". Normally left out: it is taken from the place.',
  },
  gender: {
    type: 'string',
    enum: ['male', 'female', 'unspecified'],
    description: 'Some classical marriage readings differ by gender. Optional.',
  },
  node: {
    type: 'string',
    enum: ['mean', 'true'],
    description:
      'Rahu and Ketu from the mean node (default, the Jyotir convention) or the true node. Only when the person asks for the true node.',
  },
  ayanamsa: {
    type: 'string',
    enum: ['lahiri', 'raman', 'krishnamurti', 'yukteshwar'],
    description:
      "Sidereal zodiac: lahiri (Chitrapaksha, default), raman, krishnamurti (KP) or yukteshwar. Only when the person asks for another ayanamsa; Jyotir's readings are verified on Lahiri, mean-node charts.",
  },
  ambiguity_choice: {
    type: 'string',
    enum: ['earlier', 'later'],
    description:
      'Only when a previous call said the local time falls in a daylight-saving change: which of the two clock readings was meant.',
  },
} as const;

export const AS_OF_PROPERTY = {
  as_of: {
    type: 'string',
    description:
      "Date the running periods and transits are read for, YYYY-MM-DD. Defaults to today in the birth place's time zone. When the person says today, pass their own date. For a birth on or after this date, periods are read at the birth moment.",
  },
} as const;

export class ToolInputError extends Error {}

export interface ResolvedBirth {
  readonly input: BirthInput;
  /** How the place was read, for the reply ("Pune, Maharashtra, IN"). */
  readonly placeLabel: string;
  /** Other places the name matched, when the first was chosen among several. */
  readonly alternatives: readonly string[];
  /** How a date or time not given in the canonical form was read, for the reply. */
  readonly notes: readonly string[];
  /** The as_of date (YYYY-MM-DD) the reply is read for; input.asOf may be a later instant. */
  readonly asOfDate: string;
  /** True when the caller passed as_of; false when it defaulted to today. */
  readonly asOfGiven: boolean;
  /** The node and ayanamsa asked for, when not the defaults. */
  readonly options: FactsOptions;
  /** True when the birth is on or after as_of, so the periods are read at the birth moment. */
  readonly readAtBirth?: boolean;
}

type Args = Readonly<Record<string, unknown>>;

function str(args: Args, key: string): string | undefined {
  const v = args[key];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') throw new ToolInputError(`${key} must be a string`);
  return v.trim();
}

function num(args: Args, key: string): number | undefined {
  const v = args[key];
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n))
    throw new ToolInputError(`${key} must be a number`);
  return n;
}

/** parseDate or parseTime, with their errors as tool errors. */
function asToolInput<T>(f: () => T): T {
  try {
    return f();
  } catch (e) {
    if (e instanceof DateInputError) throw new ToolInputError(e.message);
    throw e;
  }
}

export const todayUtc = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

/** Today's date on the wall clock of a zone (UTC for a zone the runtime does not know). */
export const todayIn = (tz: string | undefined, now: Date = new Date()): string =>
  localDay(now.getTime(), tz);

function oneOf<T extends string>(args: Args, key: string, allowed: readonly T[]): T | undefined {
  const v = str(args, key);
  if (v === undefined) return undefined;
  if (!(allowed as readonly string[]).includes(v)) {
    throw new ToolInputError(`${key} must be one of ${allowed.join(', ')}`);
  }
  return v as T;
}

/** "Pune, Maharashtra, India" -> name "pune", qualifiers ["maharashtra", "india"]. */
function splitPlace(q: string): { name: string; qualifiers: string[] } {
  const parts = q
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return { name: parts[0] ?? '', qualifiers: parts.slice(1).map((p) => p.toLowerCase()) };
}

const placeLabelOf = (p: { name: string; admin1: string; countryCode: string }): string =>
  [p.name, p.admin1, p.countryCode].filter((s) => s.length > 0).join(', ');

export interface PlaceMatch {
  readonly name: string;
  readonly label: string;
  readonly country: string;
  readonly lat: number;
  readonly lon: number;
  readonly tz: string;
  readonly population: number;
}

/** Places matching a free-text query, best first (qualifier matches, then population). */
export async function findPlaces(
  places: PlaceSearch,
  query: string,
  limit = 5,
): Promise<PlaceMatch[]> {
  const { name, qualifiers } = splitPlace(query);
  if (name.length < 2) throw new ToolInputError('place needs at least two letters');
  const r = await places.search(name, 50);
  if (!r.ok) throw new Error(`place search failed: ${r.message}`);
  const score = (h: (typeof r.value)[number]): number => {
    const hay = [h.admin1, h.country, h.countryCode].map((s) => s.toLowerCase());
    return qualifiers.filter((q) => hay.some((s) => s === q || s.startsWith(q))).length;
  };
  return [...r.value]
    .sort((a, b) => score(b) - score(a) || b.population - a.population)
    .slice(0, limit)
    .map((h) => ({
      name: h.name,
      label: placeLabelOf(h),
      country: h.country,
      lat: h.lat,
      lon: h.lon,
      tz: h.tz,
      population: h.population,
    }));
}

/** Validates the birth arguments and resolves the place, ready for the engine. */
export async function resolveBirth(
  args: Args,
  places: PlaceSearch,
  now: Date = new Date(),
): Promise<ResolvedBirth> {
  const order = oneOf<DateOrder>(args, 'date_order', ['DMY', 'MDY']);
  const notes: string[] = [];
  const d = asToolInput(() => parseDate(str(args, 'date') ?? '', 'date', order));
  if (d.note) notes.push(d.note);
  const date = d.iso;
  const rawTime = str(args, 'time');
  const accuracy =
    oneOf(args, 'time_accuracy', ['exact', 'approximate', 'unknown'] as const) ??
    (rawTime === undefined ? 'unknown' : 'exact');
  let time: string | undefined;
  if (accuracy !== 'unknown') {
    if (rawTime === undefined)
      throw new ToolInputError('time is required unless time_accuracy is unknown');
    const t = asToolInput(() => parseTime(rawTime));
    if (t.note) notes.push(t.note);
    time = t.clock;
  }
  const plusMinus = num(args, 'time_plus_minus_minutes') ?? 30;
  if (!Number.isInteger(plusMinus) || plusMinus < 1 || plusMinus > 720) {
    throw new ToolInputError('time_plus_minus_minutes must be a whole number from 1 to 720');
  }
  const gender = oneOf(args, 'gender', ['male', 'female', 'unspecified'] as const);
  const ambiguityChoice = oneOf(args, 'ambiguity_choice', ['earlier', 'later'] as const);
  const node = oneOf(args, 'node', ['mean', 'true'] as const);
  const ayanamsa = oneOf(args, 'ayanamsa', [
    'lahiri',
    'raman',
    'krishnamurti',
    'yukteshwar',
  ] as const satisfies readonly AyanamsaName[]);
  const options: FactsOptions = {
    ...(node !== undefined ? { node } : {}),
    ...(ayanamsa !== undefined ? { ayanamsa } : {}),
  };

  const lat = num(args, 'latitude');
  const lon = num(args, 'longitude');
  let tz = str(args, 'timezone');
  let placeLabel: string;
  let alternatives: string[] = [];
  let at: { lat: number; lon: number };
  if (lat !== undefined && lon !== undefined) {
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180)
      throw new ToolInputError('latitude or longitude out of range');
    at = { lat, lon };
    const near = await places.nearest(lat, lon);
    const hit = near.ok ? near.value : null;
    tz ??= hit?.tz;
    if (tz === undefined) {
      throw new ToolInputError('no time zone known near these coordinates; pass timezone');
    }
    placeLabel =
      str(args, 'place') ?? (hit ? `near ${placeLabelOf(hit)}` : `${String(lat)}, ${String(lon)}`);
  } else {
    const q = str(args, 'place');
    if (q === undefined) throw new ToolInputError('give place, or latitude and longitude');
    const hits = await findPlaces(places, q, 4);
    const first = hits[0];
    if (!first) {
      throw new ToolInputError(
        `no place matched "${q}". Try the nearest larger town, or pass latitude and longitude`,
      );
    }
    at = { lat: first.lat, lon: first.lon };
    tz ??= first.tz;
    placeLabel = first.label;
    alternatives = hits.slice(1).map((h) => h.label);
  }

  const rawAsOf = str(args, 'as_of');
  let asOf: string;
  if (rawAsOf === undefined) asOf = todayIn(tz, now);
  else {
    const a = asToolInput(() => parseDate(rawAsOf, 'as_of', order));
    if (a.note) notes.push(a.note);
    asOf = a.iso;
  }
  if (rawAsOf !== undefined && asOf < date) {
    throw new ToolInputError(
      `as_of ${asOf} is before the birth date ${date}; leave as_of out, or give a date on or after the birth`,
    );
  }

  const time_ =
    accuracy === 'unknown'
      ? { timeAccuracy: 'unknown' as const }
      : accuracy === 'exact'
        ? { timeAccuracy: 'exact' as const, localTime: time }
        : { timeAccuracy: 'window' as const, localTime: time, plusMinusMin: plusMinus };
  const input = {
    ...time_,
    localDate: date,
    place: { ...at, tz, label: placeLabel },
    asOf,
    ...(gender !== undefined ? { gender } : {}),
    ...(ambiguityChoice !== undefined ? { ambiguityChoice } : {}),
  } as BirthInput;
  return {
    input,
    placeLabel,
    alternatives,
    notes,
    asOfDate: asOf,
    asOfGiven: rawAsOf !== undefined,
    options,
  };
}
