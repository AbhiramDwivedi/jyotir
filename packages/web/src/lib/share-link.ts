/**
 * Share link v1 (ADR 0009, plan section 10): `#v1:` + base64url(deflate-raw(JSON)).
 *
 * The payload lives in the URL fragment only, so it never reaches a server log. It is not
 * encryption: anyone with the link can read the birth date, time and place. Opening a link
 * never saves anything.
 */
import type { BirthInput, IsoDate, LocalClock } from '@jyotir/predict/src/api';

export const SHARE_PREFIX = '#v1:';

export type Gender = 'male' | 'female' | 'unspecified';
export type ShareTimeAccuracy = 'exact' | 'unknown' | { readonly plusMinusMin: number };

/** Schema v1. Field order here is the canonical JSON order. */
export interface ShareV1 {
  readonly name?: string;
  readonly gender: Gender;
  readonly localDate: string; // YYYY-MM-DD
  readonly localTime?: string; // HH:MM or HH:MM:SS; absent iff timeAccuracy is 'unknown'
  readonly timeAccuracy: ShareTimeAccuracy;
  readonly lat: number;
  readonly lon: number;
  /** IANA zone name, or 'LMT' for local mean time (longitude / 15 h). */
  readonly tz: string;
  /** Fixed UTC offset in seconds east; wins over tz. */
  readonly offsetOverride?: number;
  readonly ambiguityChoice?: 'earlier' | 'later';
  /** The as-of date of the dasha "now" (ADR 0010): part of the link so the report is reproducible. */
  readonly asOf: string;
  /** Display label of the place (e.g. "Allahabad, Uttar Pradesh, IN"). */
  readonly place?: string;
}

export const LMT = 'LMT';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const MAX_WINDOW_MIN = 12 * 60;
export const MAX_NAME_LEN = 80;

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isFiniteNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function isValidIsoDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number) as [number, number, number];
  if (m < 1 || m > 12 || d < 1) return false;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= days;
}

export const isValidClock = (s: string): boolean => TIME_RE.test(s);

/** Structural validation of a decoded payload; unknown keys are rejected so typos surface. */
export function checkShare(x: unknown): Checked<ShareV1> {
  const bad = (error: string): Checked<ShareV1> => ({ ok: false, error });
  if (!isObj(x)) return bad('payload is not an object');
  const allowed = new Set([
    'name',
    'gender',
    'localDate',
    'localTime',
    'timeAccuracy',
    'lat',
    'lon',
    'tz',
    'offsetOverride',
    'ambiguityChoice',
    'asOf',
    'place',
  ]);
  for (const k of Object.keys(x)) if (!allowed.has(k)) return bad(`unknown field ${k}`);
  const { name, gender, localDate, localTime, timeAccuracy, lat, lon, tz } = x;
  const { offsetOverride, ambiguityChoice, asOf, place } = x;
  if (name !== undefined && (typeof name !== 'string' || name.length > MAX_NAME_LEN))
    return bad('name');
  if (gender !== 'male' && gender !== 'female' && gender !== 'unspecified') return bad('gender');
  if (typeof localDate !== 'string' || !isValidIsoDate(localDate)) return bad('localDate');
  if (typeof asOf !== 'string' || !isValidIsoDate(asOf)) return bad('asOf');
  let acc: ShareTimeAccuracy;
  if (timeAccuracy === 'exact' || timeAccuracy === 'unknown') acc = timeAccuracy;
  else if (
    isObj(timeAccuracy) &&
    Object.keys(timeAccuracy).length === 1 &&
    isFiniteNum(timeAccuracy.plusMinusMin) &&
    Number.isInteger(timeAccuracy.plusMinusMin) &&
    timeAccuracy.plusMinusMin >= 1 &&
    timeAccuracy.plusMinusMin <= MAX_WINDOW_MIN
  )
    acc = { plusMinusMin: timeAccuracy.plusMinusMin };
  else return bad('timeAccuracy');
  if (acc === 'unknown') {
    if (localTime !== undefined) return bad('localTime must be absent for an unknown time');
  } else if (typeof localTime !== 'string' || !isValidClock(localTime)) return bad('localTime');
  if (!isFiniteNum(lat) || lat < -90 || lat > 90) return bad('lat');
  if (!isFiniteNum(lon) || lon < -180 || lon > 180) return bad('lon');
  if (typeof tz !== 'string' || tz.length === 0 || tz.length > 64) return bad('tz');
  if (
    offsetOverride !== undefined &&
    (!isFiniteNum(offsetOverride) ||
      !Number.isInteger(offsetOverride) ||
      Math.abs(offsetOverride) > 16 * 3600)
  )
    return bad('offsetOverride');
  if (ambiguityChoice !== undefined && ambiguityChoice !== 'earlier' && ambiguityChoice !== 'later')
    return bad('ambiguityChoice');
  if (place !== undefined && (typeof place !== 'string' || place.length > 200)) return bad('place');
  return {
    ok: true,
    value: {
      ...(name !== undefined && name !== '' ? { name } : {}),
      gender,
      localDate,
      ...(acc !== 'unknown' ? { localTime: localTime as string } : {}),
      timeAccuracy: acc,
      lat,
      lon,
      tz,
      ...(offsetOverride !== undefined ? { offsetOverride } : {}),
      ...(ambiguityChoice !== undefined ? { ambiguityChoice } : {}),
      asOf,
      ...(place !== undefined && place !== '' ? { place } : {}),
    },
  };
}

/** The engine input for a share payload. */
export function toBirthInput(s: ShareV1): BirthInput {
  const place = {
    lat: s.lat,
    lon: s.lon,
    ...(s.offsetOverride !== undefined
      ? { offsetOverrideSec: s.offsetOverride }
      : s.tz === LMT
        ? { lmt: true }
        : { tz: s.tz }),
    ...(s.place !== undefined ? { label: s.place } : {}),
  };
  const time =
    s.timeAccuracy === 'unknown'
      ? { timeAccuracy: 'unknown' as const }
      : s.timeAccuracy === 'exact'
        ? { timeAccuracy: 'exact' as const, localTime: s.localTime as LocalClock }
        : {
            timeAccuracy: 'window' as const,
            localTime: s.localTime as LocalClock,
            plusMinusMin: s.timeAccuracy.plusMinusMin,
          };
  return {
    ...time,
    localDate: s.localDate as IsoDate,
    place,
    ...(s.ambiguityChoice !== undefined ? { ambiguityChoice: s.ambiguityChoice } : {}),
    asOf: s.asOf as IsoDate,
    gender: s.gender,
  } as BirthInput;
}

// ------------------------------------------------------------------ bytes

const toBase64Url = (bytes: Uint8Array): string => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (s: string): Uint8Array => {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('not base64url');
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const body = new Response(bytes as BodyInit).body;
  if (body === null) throw new Error('no stream body');
  return new Uint8Array(await new Response(body.pipeThrough(stream)).arrayBuffer());
}

/** Raw DEFLATE (RFC 1951). CompressionStream where available, else fflate (loaded lazily). */
export async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream !== 'undefined')
    return pipe(bytes, new CompressionStream('deflate-raw'));
  const { deflateSync } = await import('fflate');
  return deflateSync(bytes, { level: 9 });
}

export async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'undefined')
    return pipe(bytes, new DecompressionStream('deflate-raw'));
  const { inflateSync } = await import('fflate');
  return inflateSync(bytes);
}

// ------------------------------------------------------------------ links

/** Canonical JSON: the ShareV1 field order, absent fields omitted. */
export function canonicalJson(s: ShareV1): string {
  const checked = checkShare(s);
  if (!checked.ok) throw new Error(`invalid share payload: ${checked.error}`);
  return JSON.stringify(checked.value);
}

export async function encodeShare(s: ShareV1): Promise<string> {
  const json = new TextEncoder().encode(canonicalJson(s));
  return SHARE_PREFIX + toBase64Url(await deflateRaw(json));
}

/** Decodes a location hash ('#v1:...'). Never throws; errors are friendly strings. */
export async function decodeShare(hash: string): Promise<Checked<ShareV1>> {
  if (!hash.startsWith(SHARE_PREFIX)) {
    return {
      ok: false,
      error: hash.length <= 1 ? 'missing' : 'This link is not a version 1 share link.',
    };
  }
  try {
    const bytes = await inflateRaw(fromBase64Url(hash.slice(SHARE_PREFIX.length)));
    const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const checked = checkShare(parsed);
    return checked.ok ? checked : { ok: false, error: `This link is damaged (${checked.error}).` };
  } catch {
    return { ok: false, error: 'This link is damaged or incomplete.' };
  }
}

/** Which fields a link would carry, for the disclosure shown before copying (plan section 10). */
export function disclosedFields(s: ShareV1): string[] {
  return [
    ...(s.name !== undefined ? ['name'] : []),
    'gender',
    'birth date',
    ...(s.localTime !== undefined ? ['birth time'] : []),
    'time accuracy',
    ...(s.place !== undefined ? ['place name'] : []),
    'coordinates',
    'time zone',
    'as-of date',
  ];
}
