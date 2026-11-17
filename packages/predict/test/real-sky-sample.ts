/**
 * The real-sky sample: charts computed from random birth data through the actual engine
 * (Moshier ephemeris, Shadbala and all), so strength gates see realistic strength. Seeded and
 * deterministic: the birth instant is uniform over 1950-01-01..2010-12-31 (UTC), the place is one
 * of a fixed list of cities, the time is known. The local clock is derived from the instant with
 * the city's historic offset (Intl), then given to the engine as a fixed offset, so no tzdata
 * loader is needed. Nothing is cached to disk.
 *
 * predict may not import @jyotir/swe-wasm (dependency-cruiser), so the loader is resolved through
 * the engine's own dependency, as test/review/generate.review.ts does.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { NORTH_INDIAN_V1, computeFacts } from '@jyotir/engine';
import type { BirthInput, Degrees, IsoDate, LocalClock } from '@jyotir/engine';
import { segmentFacts } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import type { FactsView } from '../src/types.js';

type Swe = Parameters<typeof computeFacts>[1]['swe'];

export const REAL_SKY_SEED = 20261117;

export const CITIES: readonly { name: string; lat: number; lon: number; tz: string }[] = [
  { name: 'Delhi', lat: 28.61, lon: 77.21, tz: 'Asia/Kolkata' },
  { name: 'Mumbai', lat: 19.08, lon: 72.88, tz: 'Asia/Kolkata' },
  { name: 'Kolkata', lat: 22.57, lon: 88.36, tz: 'Asia/Kolkata' },
  { name: 'Chennai', lat: 13.08, lon: 80.27, tz: 'Asia/Kolkata' },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59, tz: 'Asia/Kolkata' },
  { name: 'Hyderabad', lat: 17.38, lon: 78.48, tz: 'Asia/Kolkata' },
  { name: 'Varanasi', lat: 25.32, lon: 83.01, tz: 'Asia/Kolkata' },
  { name: 'Pune', lat: 18.52, lon: 73.86, tz: 'Asia/Kolkata' },
  { name: 'Kathmandu', lat: 27.72, lon: 85.32, tz: 'Asia/Kathmandu' },
  { name: 'Colombo', lat: 6.93, lon: 79.86, tz: 'Asia/Colombo' },
  { name: 'London', lat: 51.51, lon: -0.13, tz: 'Europe/London' },
  { name: 'New York', lat: 40.71, lon: -74.01, tz: 'America/New_York' },
  { name: 'San Francisco', lat: 37.77, lon: -122.42, tz: 'America/Los_Angeles' },
  { name: 'Toronto', lat: 43.65, lon: -79.38, tz: 'America/Toronto' },
  { name: 'Sydney', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' },
  { name: 'Singapore', lat: 1.35, lon: 103.82, tz: 'Asia/Singapore' },
  { name: 'Dubai', lat: 25.2, lon: 55.27, tz: 'Asia/Dubai' },
  { name: 'Nairobi', lat: -1.29, lon: 36.82, tz: 'Africa/Nairobi' },
  { name: 'Sao Paulo', lat: -23.55, lon: -46.63, tz: 'America/Sao_Paulo' },
  { name: 'Tokyo', lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo' },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function loadEphemeris(): Promise<Swe> {
  const engineDir = fileURLToPath(new URL('../../engine/package.json', import.meta.url));
  const entry = createRequire(engineDir).resolve('@jyotir/swe-wasm');
  const mod = (await import(entry)) as { loadSwe: () => Promise<Swe> };
  return mod.loadSwe();
}

const START = Date.UTC(1950, 0, 1);
const END = Date.UTC(2010, 11, 31, 23, 59, 59);
const pad = (n: number): string => String(n).padStart(2, '0');

/** The local civil date, clock and offset (seconds) of a UTC instant in an IANA zone. */
function localOf(ms: number, tz: string): { date: string; clock: string; offsetSec: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(ms));
  const g = (t: string): number => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'));
  const minuteMs = Math.floor(ms / 60_000) * 60_000;
  return {
    date: `${String(g('year'))}-${pad(g('month'))}-${pad(g('day'))}`,
    clock: `${pad(g('hour'))}:${pad(g('minute'))}`,
    offsetSec: Math.round((asUtc - minuteMs) / 1000),
  };
}

export const REAL_SKY_SIZE = 2000;

/** `n` chart views from the real engine; each view is the segment at birth. */
export async function realSkyViews(n = REAL_SKY_SIZE, seed = REAL_SKY_SEED): Promise<FactsView[]> {
  const swe = await loadEphemeris();
  const r = mulberry32(seed);
  const out: FactsView[] = [];
  while (out.length < n) {
    const ms = START + Math.floor(r() * (END - START));
    const city = CITIES[Math.floor(r() * CITIES.length)];
    if (city === undefined) throw new Error('no city');
    const loc = localOf(ms, city.tz);
    const input: BirthInput = {
      localDate: loc.date as IsoDate,
      timeAccuracy: 'exact',
      localTime: loc.clock as LocalClock,
      place: {
        lat: city.lat as Degrees,
        lon: city.lon as Degrees,
        offsetOverrideSec: loc.offsetSec,
      },
      asOf: loc.date as IsoDate,
      gender: 'unspecified',
    };
    const res = computeFacts(input, { swe, profile: NORTH_INDIAN_V1 });
    if (!res.ok) continue; // a rare ambiguity; draw again
    const [seg] = segmentFacts(res.value);
    out.push(factsView(seg.value));
  }
  return out;
}
