import { nodeFsFetcher } from '@jyotir/places/node';
import { describe, expect, it } from 'vitest';
import { geonamesPlaceSearch, placeLabel, PlaceSearchError } from './places';

// Integration: the web adapter over the real GeoNames shards (packages/places/data) read with
// the Node fetcher. Expected values are geographic facts, not this code's output.
const places = geonamesPlaceSearch(nodeFsFetcher());

describe('place search (GeoNames shards, Node fetcher)', () => {
  it('finds Allahabad as Prayagraj, Uttar Pradesh, India in Asia/Kolkata', async () => {
    const [hit] = await places.search('Allahabad', 5);
    expect(hit && placeLabel(hit)).toBe('Prayagraj, Uttar Pradesh, India');
    expect(hit?.alias).toBe('Allahabad');
    expect(hit?.tz).toBe('Asia/Kolkata');
    expect(hit?.lat).toBeCloseTo(25.45, 1);
    expect(hit?.lon).toBeCloseTo(81.84, 1);
  });

  it('has no alias when the query matches the name itself', async () => {
    const [hit] = await places.search('London', 3);
    expect(hit && placeLabel(hit)).toBe('London, England, United Kingdom');
    expect(hit?.alias).toBeUndefined();
    expect(hit?.tz).toBe('Europe/London');
  });

  it('accepts Devanagari input', async () => {
    const [hit] = await places.search('दिल्ली', 3);
    expect(hit?.name).toBe('Delhi');
    expect(hit?.alias).toBe('दिल्ली');
    expect(hit?.tz).toBe('Asia/Kolkata');
  });

  it('returns nothing for a one-letter query', async () => {
    expect(await places.search('a', 5)).toEqual([]);
  });

  it('nearest() names the closest town and its zone (coordinates path)', async () => {
    const near = await places.nearest(25.45, 81.85);
    expect(near?.name).toBe('Prayagraj');
    expect(near?.tz).toBe('Asia/Kolkata');
    expect(near?.distanceKm).toBeLessThan(10);
    // Kathmandu valley: Nepal's own zone, not India's
    expect((await places.nearest(27.7, 85.32))?.tz).toBe('Asia/Kathmandu');
    // mid-Pacific: nothing within ~650 km
    expect(await places.nearest(-40, -130)).toBeUndefined();
  });

  it('turns a failed shard fetch into a PlaceSearchError', async () => {
    const broken = geonamesPlaceSearch(() => Promise.reject(new Error('offline')));
    await expect(broken.search('Delhi', 3)).rejects.toBeInstanceOf(PlaceSearchError);
  });
});
