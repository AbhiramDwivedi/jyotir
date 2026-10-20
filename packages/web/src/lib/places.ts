/**
 * Place search over the offline GeoNames shards of @jyotir/places (ADR 5). The shards are
 * copied to public/places/ at build time (scripts/copy-assets.mjs) and fetched on demand from
 * the site itself; the query never leaves the device. The UI codes against the small
 * PlaceSearch interface below, so tests can pass a stub (src/test/stub-places.ts).
 */
import { createPlaceSearch, normalizeQuery, type TextFetcher } from '@jyotir/places';
import { assetPath } from './base-path';

export interface Place {
  readonly name: string;
  /** State / province; may be empty. */
  readonly admin1: string;
  /** ISO country code ("IN"). */
  readonly countryCode: string;
  /** Country name ("India"). */
  readonly country: string;
  readonly lat: number;
  readonly lon: number;
  /** IANA time zone name. */
  readonly tz: string;
  /** The alternate name the query matched ("Allahabad" for Prayagraj), when it differs. */
  readonly alias?: string;
}

export interface NearestPlace extends Place {
  readonly distanceKm: number;
}

/** Thrown when the place data cannot be read (offline before the shard was cached, bad data). */
export class PlaceSearchError extends Error {
  override readonly name = 'PlaceSearchError';
}

export interface PlaceSearch {
  search(query: string, limit: number): Promise<readonly Place[]>;
  /** The closest known town within ~650 km, or undefined (open sea, poles). */
  nearest(lat: number, lon: number): Promise<NearestPlace | undefined>;
}

const titleCase = (s: string): string =>
  s.replace(/(^|\s)(\p{Ll})/gu, (_m, sp: string, c: string) => sp + c.toUpperCase());

/** The PlaceSearch of @jyotir/places over any text fetcher (browser: own static files). */
export function geonamesPlaceSearch(fetchText: TextFetcher): PlaceSearch {
  const ps = createPlaceSearch(fetchText);
  return {
    async search(query, limit) {
      const r = await ps.search(query, limit);
      if (!r.ok) {
        if (r.error === 'bad-input') return [];
        throw new PlaceSearchError(r.message);
      }
      return r.value.map((h) => {
        const alias = h.matched !== normalizeQuery(h.name) ? h.matched : undefined;
        return {
          name: h.name,
          admin1: h.admin1,
          countryCode: h.countryCode,
          country: h.country,
          lat: h.lat,
          lon: h.lon,
          tz: h.tz,
          ...(alias !== undefined
            ? { alias: /\p{Ll}/u.test(alias) ? titleCase(alias) : alias }
            : {}),
        };
      });
    },
    async nearest(lat, lon) {
      const r = await ps.nearest(lat, lon);
      if (!r.ok) {
        if (r.error === 'bad-input') return undefined;
        throw new PlaceSearchError(r.message);
      }
      if (r.value === null) return undefined;
      const h = r.value;
      return {
        name: h.name,
        admin1: h.admin1,
        countryCode: h.countryCode,
        country: h.country,
        lat: h.lat,
        lon: h.lon,
        tz: h.tz,
        distanceKm: h.distanceKm,
      };
    },
  };
}

/** Fetches a place data file from the site's own public/places/ (respecting the base path). */
export const browserPlacesFetcher: TextFetcher = async (rel) => {
  const res = await fetch(assetPath(`places/${rel}`));
  if (!res.ok) throw new Error(`HTTP ${String(res.status)} for places/${rel}`);
  return res.text();
};

let shared: PlaceSearch | undefined;

/** The app's place search (browser only; created on first use). */
export function placeSearch(): PlaceSearch {
  shared ??= geonamesPlaceSearch(browserPlacesFetcher);
  return shared;
}

/** "Prayagraj, Uttar Pradesh, India" (state omitted when GeoNames has none). */
export const placeLabel = (p: Pick<Place, 'name' | 'admin1' | 'country'>): string =>
  [p.name, p.admin1, p.country].filter((s) => s.length > 0).join(', ');
