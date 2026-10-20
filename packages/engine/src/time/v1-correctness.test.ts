/**
 * V1 correctness (plan section 8): offsets and ambiguity checked against
 * independent facts, quoted from the human-readable IANA tzdata 2026e source
 * files (zic input, not our compiled tables) and from civil-time law where
 * stated. Expected UTC instants are computed by hand from those lines.
 */
import { describe, expect, it } from 'vitest';
import { resolveBirthTime } from './resolve.js';
import { birth, ok, zone } from './test-helpers.js';

const KOL = { lat: 22.5726, lon: 88.3639, tz: 'Asia/Kolkata' };

describe('V1 time: Asia/Kolkata history (tzdata asia, Zone Asia/Kolkata)', () => {
  it('1943-06-01 12:00 is war time +06:30 ("5:30 1:00 %z 1942 Sep .. 1945 Oct 15")', async () => {
    const r = ok(resolveBirthTime(birth('1943-06-01', '12:00', KOL), await zone('Asia/Kolkata')));
    expect(r.offsetSec).toBe(6 * 3600 + 30 * 60);
    expect(r.utc).toBe('1943-06-01T05:30:00Z');
    expect(r.offsetSource).toBe('tzdb');
    expect(r.tzdbVersion).toBe('2026e');
  });

  it('1900-01-01 12:00 is Madras time +05:21:10 ("5:21:10 - MMT 1906 Jan 1")', async () => {
    const r = ok(resolveBirthTime(birth('1900-01-01', '12:00', KOL), await zone('Asia/Kolkata')));
    expect(r.offsetSec).toBe(5 * 3600 + 21 * 60 + 10);
    expect(r.utc).toBe('1900-01-01T06:38:50Z');
  });

  it('1950-03-15 08:00 is IST +05:30', async () => {
    const r = ok(resolveBirthTime(birth('1950-03-15', '08:00', KOL), await zone('Asia/Kolkata')));
    expect(r.offsetSec).toBe(19800);
    expect(r.utc).toBe('1950-03-15T02:30:00Z');
  });

  it('LMT before the first transition: 1850 is +05:53:28 ("5:53:28 - LMT 1854 Jun 28")', async () => {
    const r = ok(
      resolveBirthTime(birth('1850-05-05', '06:00:00', KOL), await zone('Asia/Kolkata')),
    );
    expect(r.offsetSec).toBe(5 * 3600 + 53 * 60 + 28);
    expect(r.utc).toBe('1850-05-05T00:06:32Z');
  });

  it('the alias Asia/Calcutta (tzdata backward: "Link Asia/Kolkata Asia/Calcutta") resolves identically', async () => {
    const t = await zone('Asia/Calcutta');
    expect(t.name).toBe('Asia/Kolkata');
    const r = ok(
      resolveBirthTime(birth('1943-06-01', '12:00', { ...KOL, tz: 'Asia/Calcutta' }), t),
    );
    expect(r.utc).toBe('1943-06-01T05:30:00Z');
  });
});

describe('V1 time: US DST 2021 (Energy Policy Act 2005: 2nd Sunday March 02:00, 1st Sunday November 02:00)', () => {
  const NY = { lat: 40.7128, lon: -74.006, tz: 'America/New_York' };

  it('2021-03-14 02:30 does not exist: TZ_GAP with both readings, no default', async () => {
    const r = resolveBirthTime(birth('2021-03-14', '02:30', NY), await zone('America/New_York'));
    expect(r.ok).toBe(false);
    const d = r.diagnostics[0];
    expect(d.code).toBe('TZ_GAP');
    expect(d.severity).toBe('error');
    // earlier: read with EDT (-4) -> 06:30Z = 01:30 EST; later: read with EST (-5) -> 07:30Z = 03:30 EDT
    expect(d.data).toMatchObject({
      earlierUtc: '2021-03-14T06:30:00Z',
      earlierLocal: '2021-03-14T01:30:00',
      laterUtc: '2021-03-14T07:30:00Z',
      laterLocal: '2021-03-14T03:30:00',
    });
  });

  it('a gap with ambiguityChoice resolves and records the choice', async () => {
    const t = await zone('America/New_York');
    const later = ok(
      resolveBirthTime(birth('2021-03-14', '02:30', NY, { ambiguityChoice: 'later' }), t),
    );
    expect(later.utc).toBe('2021-03-14T07:30:00Z');
    expect(later.offsetSec).toBe(-4 * 3600);
    expect(later.warnings.map((w) => w.code)).toContain('TZ_GAP');
    const earlier = ok(
      resolveBirthTime(birth('2021-03-14', '02:30', NY, { ambiguityChoice: 'earlier' }), t),
    );
    expect(earlier.utc).toBe('2021-03-14T06:30:00Z');
    expect(earlier.offsetSec).toBe(-5 * 3600);
  });

  it('2021-11-07 01:30 occurs twice: TZ_AMBIGUOUS with two instants an hour apart', async () => {
    const t = await zone('America/New_York');
    const r = resolveBirthTime(birth('2021-11-07', '01:30', NY), t);
    expect(r.ok).toBe(false);
    const d = r.diagnostics[0];
    expect(d.code).toBe('TZ_AMBIGUOUS');
    expect(d.data).toMatchObject({
      earlierUtc: '2021-11-07T05:30:00Z',
      earlierAbbr: 'EDT',
      laterUtc: '2021-11-07T06:30:00Z',
      laterAbbr: 'EST',
    });
    const e = ok(
      resolveBirthTime(birth('2021-11-07', '01:30', NY, { ambiguityChoice: 'earlier' }), t),
    );
    const l = ok(
      resolveBirthTime(birth('2021-11-07', '01:30', NY, { ambiguityChoice: 'later' }), t),
    );
    expect(Date.parse(l.utc) - Date.parse(e.utc)).toBe(3600_000);
  });

  it('LMT before 1883: -4:56:02 ("Zone America/New_York -4:56:02 - LMT 1883 Nov 18 17:00u")', async () => {
    const r = ok(
      resolveBirthTime(birth('1880-07-04', '12:00', NY), await zone('America/New_York')),
    );
    expect(r.offsetSec).toBe(-(4 * 3600 + 56 * 60 + 2));
    expect(r.utc).toBe('1880-07-04T16:56:02Z');
  });
});

describe('V1 time: Europe/London double summer time (tzdata europe, "Rule GB-Eire 1941 only May Sun>=2 1:00s 2:00 BDST")', () => {
  it('1941-06-15 12:00 is +02:00 BDST', async () => {
    const r = ok(
      resolveBirthTime(
        birth('1941-06-15', '12:00', { lat: 51.5, lon: -0.12, tz: 'Europe/London' }),
        await zone('Europe/London'),
      ),
    );
    expect(r.offsetSec).toBe(7200);
    expect(r.utc).toBe('1941-06-15T10:00:00Z');
  });
});

describe('V1 time: southern hemisphere, Australia/Sydney (tzdata australasia, Rule AN 2008 max: Apr Sun>=1 2:00s off, Oct Sun>=1 2:00s on)', () => {
  const SYD = { lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' };
  it('January is AEDT +11:00, July is AEST +10:00', async () => {
    const t = await zone('Australia/Sydney');
    expect(ok(resolveBirthTime(birth('2021-01-15', '12:00', SYD), t)).offsetSec).toBe(11 * 3600);
    expect(ok(resolveBirthTime(birth('2021-07-15', '12:00', SYD), t)).offsetSec).toBe(10 * 3600);
  });
  it('2021-04-04 02:30 is a fold; 2021-10-03 02:30 is a gap', async () => {
    const t = await zone('Australia/Sydney');
    const f = resolveBirthTime(birth('2021-04-04', '02:30', SYD), t);
    expect(f.ok ? 'ok' : f.diagnostics[0].code).toBe('TZ_AMBIGUOUS');
    expect(f.ok ? {} : f.diagnostics[0].data).toMatchObject({
      earlierUtc: '2021-04-03T15:30:00Z',
      laterUtc: '2021-04-03T16:30:00Z',
    });
    const g = resolveBirthTime(birth('2021-10-03', '02:30', SYD), t);
    expect(g.ok ? 'ok' : g.diagnostics[0].code).toBe('TZ_GAP');
    expect(g.ok ? {} : g.diagnostics[0].data).toMatchObject({
      earlierUtc: '2021-10-02T15:30:00Z',
      laterUtc: '2021-10-02T16:30:00Z',
    });
  });
});
