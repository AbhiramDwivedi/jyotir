/**
 * Place search, coded against a small interface so the offline GeoNames package
 * (@jyotir/places, createPlaceSearch(fetchText)) can replace the stub without touching the UI.
 *
 * TODO(M4a2): swap stubPlaceSearch for createPlaceSearch from @jyotir/places once it is on main.
 */
export interface Place {
  readonly name: string;
  readonly admin1: string;
  readonly country: string;
  readonly lat: number;
  readonly lon: number;
  /** IANA time zone name. */
  readonly tz: string;
}

export interface PlaceSearch {
  search(query: string, limit: number): Promise<readonly Place[]>;
  nearest(lat: number, lon: number): Promise<Place | undefined>;
}

type StubPlace = Place & { readonly alt?: readonly string[] };

/** A handful of hard-coded places for development and tests (GeoNames-style records). */
export const STUB_PLACES: readonly StubPlace[] = [
  {
    name: 'Allahabad',
    alt: ['Prayagraj'],
    admin1: 'Uttar Pradesh',
    country: 'IN',
    lat: 25.45,
    lon: 81.85,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'Delhi',
    alt: ['New Delhi'],
    admin1: 'Delhi',
    country: 'IN',
    lat: 28.6139,
    lon: 77.209,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'Mumbai',
    alt: ['Bombay'],
    admin1: 'Maharashtra',
    country: 'IN',
    lat: 19.076,
    lon: 72.8777,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'Porbandar',
    admin1: 'Gujarat',
    country: 'IN',
    lat: 21.6417,
    lon: 69.6293,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'London',
    admin1: 'England',
    country: 'GB',
    lat: 51.5074,
    lon: -0.1278,
    tz: 'Europe/London',
  },
];

const strip = (p: StubPlace): Place => ({
  name: p.name,
  admin1: p.admin1,
  country: p.country,
  lat: p.lat,
  lon: p.lon,
  tz: p.tz,
});

export function stubPlaceSearch(places: readonly StubPlace[] = STUB_PLACES): PlaceSearch {
  return {
    search(query, limit) {
      const q = query.trim().toLowerCase();
      if (q.length === 0) return Promise.resolve([]);
      const hits = places.filter((p) =>
        [p.name, ...(p.alt ?? [])].some((n) => n.toLowerCase().startsWith(q)),
      );
      return Promise.resolve(hits.slice(0, limit).map(strip));
    },
    nearest(lat, lon) {
      let best: StubPlace | undefined;
      let bestD = Infinity;
      for (const p of places) {
        const d = (p.lat - lat) ** 2 + ((p.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return Promise.resolve(best && strip(best));
    },
  };
}

/** The app's place search (the stub until @jyotir/places lands). */
export const placeSearch: PlaceSearch = stubPlaceSearch();

export const placeLabel = (p: Place): string =>
  [p.name, p.admin1, p.country].filter((s) => s.length > 0).join(', ');
