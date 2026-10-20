/** A hard-coded PlaceSearch test double (GeoNames-style records); the app uses @jyotir/places. */
import type { NearestPlace, Place, PlaceSearch } from '../lib/places';

type StubPlace = Place & { readonly alt?: readonly string[] };

export const STUB_PLACES: readonly StubPlace[] = [
  {
    name: 'Prayagraj',
    alt: ['Allahabad'],
    admin1: 'Uttar Pradesh',
    countryCode: 'IN',
    country: 'India',
    lat: 25.44478,
    lon: 81.84322,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'Delhi',
    alt: ['New Delhi', 'दिल्ली'],
    admin1: 'Delhi',
    countryCode: 'IN',
    country: 'India',
    lat: 28.65195,
    lon: 77.23149,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'Mumbai',
    alt: ['Bombay'],
    admin1: 'Maharashtra',
    countryCode: 'IN',
    country: 'India',
    lat: 19.07283,
    lon: 72.88261,
    tz: 'Asia/Kolkata',
  },
  {
    name: 'London',
    admin1: 'England',
    countryCode: 'GB',
    country: 'United Kingdom',
    lat: 51.50853,
    lon: -0.12574,
    tz: 'Europe/London',
  },
];

const strip = (p: StubPlace, alias?: string): Place => ({
  name: p.name,
  admin1: p.admin1,
  countryCode: p.countryCode,
  country: p.country,
  lat: p.lat,
  lon: p.lon,
  tz: p.tz,
  ...(alias !== undefined ? { alias } : {}),
});

export function stubPlaceSearch(places: readonly StubPlace[] = STUB_PLACES): PlaceSearch {
  return {
    search(query, limit) {
      const q = query.trim().toLowerCase();
      if (q.length < 2) return Promise.resolve([]);
      const hits: Place[] = [];
      for (const p of places) {
        if (p.name.toLowerCase().startsWith(q)) hits.push(strip(p));
        else {
          const alt = p.alt?.find((n) => n.toLowerCase().startsWith(q));
          if (alt !== undefined) hits.push(strip(p, alt));
        }
      }
      return Promise.resolve(hits.slice(0, limit));
    },
    nearest(lat, lon) {
      let best: NearestPlace | undefined;
      for (const p of places) {
        const km = 111.2 * Math.hypot(p.lat - lat, (p.lon - lon) * Math.cos((lat * Math.PI) / 180));
        if (km < 650 && (best === undefined || km < best.distanceKm))
          best = { ...strip(p), distanceKm: km };
      }
      return Promise.resolve(best);
    },
  };
}
