/**
 * M6c yogas. Every expectation is worked out by hand from the yoga's textbook
 * condition and the stated positions (sign lords, whole-sign houses, BPHS 26.3-4
 * graha drishti), never from the code's own output. Each block has near-misses
 * that must not trigger. The real chart is Nehru (review fixture), checked by
 * hand from its D1 positions in the comment above that test.
 */
import { SIGNS } from '@jyotir/engine';
import type { Graha } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { YOGA_DEFINITIONS, yogaReport } from '../src/index.js';
import type { FactsSource, YogaFinding, YogaReport } from '../src/index.js';
import { chart } from './helpers.js';
import { positionsChart } from './positions.js';
import { reviewFacts } from './review/facts.js';

type Planets = Record<Exclude<Graha, 'Ketu'>, string>;
/** Everything in Aries unless a test moves it. */
const BASE: Planets = {
  Sun: 'Aries 10',
  Moon: 'Aries 20',
  Mars: 'Aries 5',
  Mercury: 'Aries 12',
  Jupiter: 'Aries 14',
  Venus: 'Aries 16',
  Saturn: 'Aries 18',
  Rahu: 'Aries 25',
};

function report(facts: FactsSource): YogaReport {
  const r = yogaReport(facts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const yogas = (lagna: string | null, over: Partial<Planets>): YogaReport =>
  report(positionsChart({ lagna, planets: { ...BASE, ...over } }));
const find = (r: YogaReport, key: string): YogaFinding | undefined =>
  r.found.find((f) => f.key === key);
const has = (r: YogaReport, key: string): boolean => find(r, key) !== undefined;
const keys = (r: YogaReport): string[] => r.found.map((f) => f.key).sort();
/** The M6c groups; the BPHS group C groups (ADR 0027) are tested in their own files. */
const M6C_GROUPS: readonly string[] = [
  'pancha-mahapurusha',
  'gajakesari',
  'chandra',
  'surya',
  'raja',
  'dhana',
  'parivartana',
  'viparita-raja',
  'neecha-bhanga',
];
const m6c = (r: YogaReport): YogaReport => ({
  ...r,
  found: r.found.filter((f) => M6C_GROUPS.includes(f.group)),
  timeDependent: r.timeDependent.filter((f) => M6C_GROUPS.includes(f.group)),
});

describe('Pancha Mahapurusha (BPHS ch. 75): own or exaltation sign in a kendra from the lagna', () => {
  it('Ruchaka: Mars exalted in Capricorn, the 10th from an Aries lagna', () => {
    const r = yogas('Aries 1', { Mars: 'Capricorn 10' });
    const f = find(r, 'ruchaka');
    expect(f?.grahas).toEqual(['Mars']);
    expect(f?.houses).toEqual([10]);
    expect(f?.tradition).toBe('classical');
  });
  it('near miss: the same Mars from a Taurus lagna is in the 9th, a trikona, not a kendra', () => {
    const r = yogas('Taurus 1', { Mars: 'Capricorn 10' });
    expect(has(r, 'ruchaka')).toBe(false);
    // Capricorn is the 10th from the Moon in Aries: the Moon count is popular only.
    expect(find(r, 'ruchaka-from-moon')?.tradition).toBe('popular');
  });
  it('near miss: Mars in the lagna but in a friend sign (Leo) gives no Ruchaka', () => {
    const r = yogas('Leo 1', { Mars: 'Leo 10' });
    expect(has(r, 'ruchaka')).toBe(false);
    expect(has(r, 'ruchaka-from-moon')).toBe(false); // Leo is the 5th from the Aries Moon
  });
  it('Bhadra, Hamsa, Malavya, Shasha in own or exaltation signs in kendras', () => {
    expect(has(yogas('Virgo 1', { Mercury: 'Virgo 20' }), 'bhadra')).toBe(true);
    expect(has(yogas('Gemini 1', { Jupiter: 'Pisces 10' }), 'hamsa')).toBe(true);
    expect(has(yogas('Virgo 1', { Venus: 'Pisces 5' }), 'malavya')).toBe(true);
    expect(has(yogas('Scorpio 1', { Saturn: 'Aquarius 5' }), 'shasha')).toBe(true);
    expect(has(yogas('Cancer 1', { Saturn: 'Libra 5' }), 'shasha')).toBe(true);
  });
  it('near miss: Saturn in Aquarius is the 2nd from a Capricorn lagna', () => {
    expect(has(yogas('Capricorn 1', { Saturn: 'Aquarius 5' }), 'shasha')).toBe(false);
  });
  it('the luminaries form none: an exalted Sun in the lagna is not a Mahapurusha yoga', () => {
    const r = yogas('Aries 1', { Mars: 'Leo 5', Saturn: 'Leo 6' });
    expect(r.found.filter((f) => f.group === 'pancha-mahapurusha')).toEqual([]);
  });
});

describe('Gajakesari: Jupiter in a kendra from the Moon', () => {
  it.each([
    ['Aries 14', true, 1],
    ['Cancer 5', true, 4],
    ['Libra 5', true, 7],
    ['Capricorn 5', true, 10],
    ['Leo 5', false, 5],
    ['Pisces 5', false, 12],
    ['Taurus 5', false, 2],
  ] as const)('Moon in Aries, Jupiter in %s: %s', (jup, present, house) => {
    const f = find(yogas('Aries 1', { Jupiter: jup }), 'gajakesari');
    expect(f !== undefined).toBe(present);
    if (f) expect(f.houses).toEqual([1, house]); // Moon, Jupiter counted from the Moon
  });
});

describe('Chandra yogas (BPHS ch. 37): Mars to Saturn in the 2nd / 12th from the Moon', () => {
  // Moon in Leo: 2nd = Virgo, 12th = Cancer, kendras Leo, Scorpio, Aquarius, Taurus. BASE is Aries (9th).
  const chandra = (r: YogaReport): string[] =>
    keys(r).filter((k) => r.found.find((f) => f.key === k)?.group === 'chandra');
  it('Sunapha: Mars in the 2nd only', () => {
    expect(chandra(yogas('Aries 1', { Moon: 'Leo 10', Mars: 'Virgo 5' }))).toEqual(['sunapha']);
  });
  it('Anapha: Saturn in the 12th only', () => {
    expect(chandra(yogas('Aries 1', { Moon: 'Leo 10', Saturn: 'Cancer 5' }))).toEqual(['anapha']);
  });
  it('Durudhara: both sides occupied', () => {
    const r = yogas('Aries 1', { Moon: 'Leo 10', Mars: 'Virgo 5', Saturn: 'Cancer 5' });
    expect(chandra(r)).toEqual(['durudhara']);
    expect(find(r, 'durudhara')?.grahas).toEqual(['Moon', 'Mars', 'Saturn']);
  });
  it('Kemadruma: only the Sun (2nd) and Rahu (12th) flank the Moon, which do not count', () => {
    const r = yogas('Aries 1', { Moon: 'Leo 10', Sun: 'Virgo 5', Rahu: 'Cancer 5' });
    expect(chandra(r)).toEqual(['kemadruma']);
  });
  it('Kemadruma is prevented by one of the five in the Moon sign (Jupiter with the Moon)', () => {
    const r = yogas('Aries 1', {
      Moon: 'Leo 10',
      Sun: 'Virgo 5',
      Rahu: 'Cancer 5',
      Jupiter: 'Leo 20',
    });
    expect(chandra(r)).toEqual([]);
  });
  it('Kemadruma near miss: the Sun and Rahu in the Moon sign do not prevent it', () => {
    const r = yogas('Aries 1', { Moon: 'Leo 10', Sun: 'Leo 5', Rahu: 'Leo 25' });
    expect(chandra(r)).toEqual(['kemadruma']);
  });
  it('Kemadruma cancelled (popular) when Jupiter is in a kendra (4th) from the Moon', () => {
    const r = yogas('Aries 1', {
      Moon: 'Leo 10',
      Sun: 'Virgo 5',
      Rahu: 'Cancer 5',
      Jupiter: 'Scorpio 5',
    });
    expect(chandra(r)).toEqual(['kemadruma', 'kemadruma-cancelled']);
    expect(find(r, 'kemadruma-cancelled')?.tradition).toBe('popular');
  });
});

describe('Surya yogas (BPHS ch. 38): Mars to Saturn in the 2nd / 12th from the Sun', () => {
  // Sun in Leo: 2nd = Virgo, 12th = Cancer.
  const surya = (r: YogaReport): string[] =>
    r.found.filter((f) => f.group === 'surya').map((f) => f.id);
  it('near miss: only the Moon (2nd) and Rahu (12th) flank the Sun', () => {
    expect(surya(yogas('Aries 1', { Sun: 'Leo 10', Moon: 'Virgo 5', Rahu: 'Cancer 5' }))).toEqual(
      [],
    );
  });
  it('Vesi: Mercury in the 2nd', () => {
    expect(surya(yogas('Aries 1', { Sun: 'Leo 10', Mercury: 'Virgo 8' }))).toEqual(['vesi']);
  });
  it('Vasi: Venus in the 12th', () => {
    expect(surya(yogas('Aries 1', { Sun: 'Leo 10', Venus: 'Cancer 8' }))).toEqual(['vasi']);
  });
  it('Ubhayachari: both', () => {
    const r = yogas('Aries 1', { Sun: 'Leo 10', Mercury: 'Virgo 8', Venus: 'Cancer 8' });
    expect(surya(r)).toEqual(['ubhayachari']);
  });
});

describe('Raja yoga (BPHS 34.11-12, 34.15) and yogakaraka (34.13, 34.17)', () => {
  // Leo lagna: Sun 1; Mercury 2, 11; Venus 3, 10; Moon 12; Mars 4, 9; Jupiter 5, 8; Saturn 6, 7.
  it('conjunction: the lagna lord Sun with the 10th lord Venus in Libra', () => {
    const r = yogas('Leo 1', { Sun: 'Libra 10', Venus: 'Libra 20' });
    const f = find(r, 'raja-yoga:Sun+Venus');
    expect(f?.via).toEqual(['conjunction']);
    expect(f?.lordships).toEqual([
      { graha: 'Sun', houses: [1] },
      { graha: 'Venus', houses: [3, 10] },
    ]);
    // Mars (4th, 9th lord) in Aries and Venus in Libra: 7th from each other, full mutual aspect.
    expect(find(r, 'raja-yoga:Mars+Venus')?.via).toEqual(['mutual aspect']);
  });
  it('34.15 near miss: the Sun with Jupiter, a 5th lord that also owns the 8th', () => {
    expect(
      has(yogas('Leo 1', { Sun: 'Libra 10', Jupiter: 'Libra 15' }), 'raja-yoga:Sun+Jupiter'),
    ).toBe(false);
  });
  it('sign exchange: the Sun in Aries and Mars in Leo (also a maha parivartana of houses 9 and 1)', () => {
    const r = yogas('Leo 1', { Sun: 'Aries 10', Mars: 'Leo 10' });
    expect(find(r, 'raja-yoga:Sun+Mars')?.via).toEqual(['sign exchange']);
    expect(find(r, 'maha-parivartana:Sun+Mars')?.via).toEqual(['houses 9 and 1 exchanged']);
  });
  it('Gemini lagna: the lagna lord Mercury (also 4th) with the 7th lord Jupiter counts, since the lagna is a kendra and a trikona', () => {
    // Gemini lagna: Mercury 1, 4; Jupiter 7, 10. Neither owns the 6th, 8th or 12th.
    const r = yogas('Gemini 1', { Mercury: 'Leo 5', Jupiter: 'Leo 10' });
    expect(find(r, 'raja-yoga:Mercury+Jupiter')?.via).toEqual(['conjunction']);
  });
  it('Aries lagna: the 5th lord Sun with the 4th lord Moon counts; two non-lagna kendra lords (4th and 10th) alone give nothing', () => {
    expect(
      has(yogas('Aries 1', { Sun: 'Cancer 5', Moon: 'Cancer 10' }), 'raja-yoga:Sun+Moon'),
    ).toBe(true);
    expect(
      has(
        yogas('Aries 1', { Moon: 'Capricorn 5', Saturn: 'Capricorn 10' }),
        'raja-yoga:Moon+Saturn',
      ),
    ).toBe(false);
  });
  it('yogakaraka by lordship: Mars for Leo, Saturn for Taurus, none for Aries', () => {
    const yk = (l: string): string[] =>
      yogas(l, {})
        .found.filter((f) => f.id === 'yogakaraka')
        .map((f) => f.grahas.join());
    expect(yk('Leo 1')).toEqual(['Mars']);
    expect(yk('Taurus 1')).toEqual(['Saturn']);
    expect(yk('Aries 1')).toEqual([]);
  });
  it('34.17: Rahu in the 10th joined with the 5th lord Jupiter (Leo lagna)', () => {
    const r = yogas('Leo 1', { Rahu: 'Taurus 10', Jupiter: 'Taurus 5' });
    expect(find(r, 'node-yogakaraka:Rahu')?.grahas).toEqual(['Jupiter', 'Rahu']);
  });
  it('34.17 near miss: Rahu in the 11th with Jupiter, Ketu in the 5th with no kendra lord on it', () => {
    const r = yogas('Leo 1', { Rahu: 'Gemini 10', Jupiter: 'Gemini 5' });
    expect(r.found.filter((f) => f.id === 'node-yogakaraka')).toEqual([]);
  });
});

describe('Dhana yoga (BPHS 41.16): 2nd/11th lord with 5th/9th lord', () => {
  // Aries lagna: Venus 2, 7; Saturn 10, 11; Sun 5; Jupiter 9, 12; Mars 1, 8; Mercury 3, 6.
  it('2nd lord Venus with 5th lord Sun, 11th lord Saturn with 9th lord Jupiter', () => {
    expect(
      find(yogas('Aries 1', { Venus: 'Leo 5', Sun: 'Leo 10' }), 'dhana-yoga:Sun+Venus')?.tradition,
    ).toBe('classical');
    expect(
      has(
        yogas('Aries 1', { Saturn: 'Sagittarius 5', Jupiter: 'Sagittarius 10' }),
        'dhana-yoga:Jupiter+Saturn',
      ),
    ).toBe(true);
  });
  it('the 2nd lord with the lagna lord is the popular extension only', () => {
    const r = yogas('Aries 1', { Venus: 'Gemini 5', Mars: 'Gemini 10' });
    expect(has(r, 'dhana-yoga:Mars+Venus')).toBe(false);
    expect(find(r, 'dhana-yoga-extended:Mars+Venus')?.via).toEqual([
      'conjunction with the lagna lord',
    ]);
  });
  it('mutual aspect of the 2nd and 9th lords is the popular extension', () => {
    const r = yogas('Aries 1', { Venus: 'Leo 5', Jupiter: 'Aquarius 5' });
    expect(find(r, 'dhana-yoga-extended:Jupiter+Venus')?.via).toEqual(['mutual aspect']);
  });
  it('near miss: the 2nd lord with the 3rd/6th lord Mercury', () => {
    const r = yogas('Aries 1', { Venus: 'Virgo 5', Mercury: 'Virgo 10' });
    expect(r.found.filter((f) => f.key.endsWith(':Mercury+Venus'))).toEqual([]);
  });
});

describe('Parivartana (Phaladipika ch. 6): maha, khala, dainya', () => {
  // Aries lagna: Mars owns Aries (1) and Scorpio (8); Mercury owns Gemini (3) and Virgo (6).
  it('khala: houses 1 and 3', () => {
    expect(
      has(
        yogas('Aries 1', { Mars: 'Gemini 5', Mercury: 'Aries 12' }),
        'khala-parivartana:Mars+Mercury',
      ),
    ).toBe(true);
  });
  it('dainya: houses 1 and 6', () => {
    expect(
      has(
        yogas('Aries 1', { Mars: 'Virgo 5', Mercury: 'Aries 12' }),
        'dainya-parivartana:Mars+Mercury',
      ),
    ).toBe(true);
  });
  it('dainya wins over khala: houses 3 and 8', () => {
    expect(
      has(
        yogas('Aries 1', { Mars: 'Gemini 5', Mercury: 'Scorpio 5' }),
        'dainya-parivartana:Mars+Mercury',
      ),
    ).toBe(true);
  });
  it('maha: Jupiter in Capricorn (10) and Saturn in Sagittarius (9)', () => {
    expect(
      has(
        yogas('Aries 1', { Jupiter: 'Capricorn 5', Saturn: 'Sagittarius 5' }),
        'maha-parivartana:Jupiter+Saturn',
      ),
    ).toBe(true);
  });
  it("near miss: Mars in Mercury's sign but Mercury in Venus's sign", () => {
    const r = yogas('Aries 1', { Mars: 'Gemini 5', Mercury: 'Taurus 5' });
    expect(r.found.filter((f) => f.group === 'parivartana')).toEqual([]);
  });
});

describe('Viparita raja yoga (Phaladipika ch. 6): 6th/8th/12th lord in 6, 8 or 12', () => {
  // Aries lagna: 6th lord Mercury, 8th lord Mars, 12th lord Jupiter.
  it('Harsha, Sarala, Vimala', () => {
    expect(find(yogas('Aries 1', { Mercury: 'Scorpio 5' }), 'harsha')?.tradition).toBe('classical');
    expect(has(yogas('Aries 1', { Mars: 'Virgo 5' }), 'sarala')).toBe(true);
    expect(has(yogas('Aries 1', { Jupiter: 'Pisces 5' }), 'vimala')).toBe(true);
  });
  it('near misses: the 6th lord in the 7th, the 8th lord in the lagna', () => {
    const r = yogas('Aries 1', { Mercury: 'Libra 5' });
    expect(has(r, 'harsha')).toBe(false);
    expect(has(r, 'sarala')).toBe(false); // Mars in Aries
  });
});

describe('Neecha bhanga (Phaladipika 7.26; other links popular)', () => {
  // Sun debilitated in Libra: dispositor Venus, exaltation-sign (Aries) lord Mars, Saturn exalted in Libra.
  const quiet: Partial<Planets> = {
    Sun: 'Libra 10',
    Venus: 'Leo 5', // 5th from Aries, 3rd from the Gemini Moon
    Mars: 'Taurus 5', // 2nd from Aries, 12th from the Moon
    Moon: 'Gemini 5',
    Saturn: 'Taurus 10',
  };
  it('the dispositor Venus in the 10th from the lagna cancels it', () => {
    const f = find(yogas('Aries 1', { ...quiet, Venus: 'Capricorn 5' }), 'neecha-bhanga:Sun');
    expect(f?.grahas).toEqual(['Sun', 'Venus']);
    expect(f?.tradition).toBe('classical');
  });
  it('near miss: neither lord in a kendra from the lagna or the Moon', () => {
    const r = yogas('Aries 1', quiet);
    expect(has(r, 'neecha-bhanga:Sun')).toBe(false);
    expect(has(r, 'neecha-bhanga-popular:Sun')).toBe(false);
  });
  it('popular: Saturn, exalted in Libra, in the 4th from the lagna', () => {
    const r = yogas('Aries 1', { ...quiet, Saturn: 'Cancer 10' });
    expect(has(r, 'neecha-bhanga:Sun')).toBe(false);
    expect(find(r, 'neecha-bhanga-popular:Sun')?.tradition).toBe('popular');
  });
  it('the Moon as dispositor is not counted from itself (Mars debilitated in Cancer)', () => {
    // Gemini lagna; Moon in Leo (3rd); Saturn, Capricorn's lord, in Libra (5th, and 3rd from the Moon).
    const near = { Mars: 'Cancer 10', Moon: 'Leo 5', Saturn: 'Libra 5' };
    expect(has(yogas('Gemini 1', near), 'neecha-bhanga:Mars')).toBe(false);
    // The Moon in Virgo is the 4th from the Gemini lagna.
    expect(has(yogas('Gemini 1', { ...near, Moon: 'Virgo 5' }), 'neecha-bhanga:Mars')).toBe(true);
  });
});

describe('source exposure and varying details', () => {
  it('unverified locators are flagged on definitions and findings, verified ones are not', () => {
    const r = yogas('Aries 1', { Sun: 'Leo 10', Venus: 'Leo 20' });
    expect(
      find(yogas('Leo 1', { Sun: 'Libra 10', Venus: 'Libra 20' }), 'raja-yoga:Sun+Venus')?.source
        .locatorChecked,
    ).toBe(true);
    expect(find(r, 'ruchaka')?.source.locatorChecked).toBe(true);
    expect(find(r, 'gajakesari')?.source.locatorChecked).toBe(true);
    const cancelled = YOGA_DEFINITIONS.find((d) => d.id === 'kemadruma-cancelled');
    expect(cancelled?.source.locatorChecked).toBe(false);
  });
  it('Harsha, Sarala and Vimala are classical (Phaladipika), matching their meaning text', () => {
    for (const id of ['harsha', 'sarala', 'vimala'] as const) {
      const d = YOGA_DEFINITIONS.find((x) => x.id === id);
      expect(d?.tradition).toBe('classical');
      expect(d?.source.text).toBe('Phaladipika');
    }
  });
  it('a yoga in every segment with different houses is flagged detailsVary, one with fixed details is not', () => {
    // Mars in Aries: house 1 from an Aries lagna, house 10 from a Cancer lagna; Ruchaka holds in both.
    // The Moon yoga from the Moon does not depend on the lagna.
    const facts = chart({
      window: ['2000-01-01T06:00:00Z', '2000-01-01T08:00:00Z'],
      lagna: [
        { from: '2000-01-01T06:00:00Z', to: '2000-01-01T07:00:00Z', value: 0 },
        { from: '2000-01-01T07:00:00Z', to: '2000-01-01T08:00:00Z', value: 3 },
      ],
      planets: { Mars: { sign: 0 }, Moon: { sign: 3 } },
    });
    const r = report(facts);
    const ruchaka = find(r, 'ruchaka');
    expect(ruchaka?.detailsVary).toBe(true);
    expect(r.timeDependent.map((f) => f.key)).not.toContain('ruchaka');
    expect(find(r, 'ruchaka-from-moon')?.detailsVary).toBeUndefined();
  });
});

describe('Rahu and Ketu', () => {
  it('take part only in the BPHS 34.17 node yogakaraka (among the M6c groups)', () => {
    for (const lagna of SIGNS)
      for (const node of SIGNS) {
        const r = yogas(`${lagna} 1`, {
          Rahu: `${node} 3`,
          Mars: 'Capricorn 3',
          Jupiter: 'Cancer 3',
        });
        for (const f of m6c(r).found)
          if (f.id !== 'node-yogakaraka')
            expect(f.grahas.filter((g) => g === 'Rahu' || g === 'Ketu')).toEqual([]);
      }
  });
});

describe('birth time', () => {
  it('unknown: lagna yogas are not evaluated, Moon yogas are, neecha bhanga only partly', () => {
    const r = yogaReport(positionsChart({ planets: { ...BASE, Mars: 'Capricorn 10' } }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const status = (id: string) => r.value.checked.find((c) => c.definition.id === id)?.status;
    expect(status('ruchaka')).toBe('not-evaluated');
    expect(status('raja-yoga')).toBe('not-evaluated');
    expect(status('gajakesari')).toBe('evaluated');
    expect(status('neecha-bhanga')).toBe('partial');
    expect(r.diagnostics.map((d) => d.code)).toContain('TIME_UNKNOWN');
    expect(has(r.value, 'ruchaka')).toBe(false);
    expect(has(r.value, 'ruchaka-from-moon')).toBe(true); // Capricorn is the 10th from the Aries Moon
  });
  it('a lagna that changes within the window makes Ruchaka time-dependent', () => {
    // Mars in Capricorn: the 10th from Aries, the 11th from Pisces.
    const facts = chart({
      window: ['2000-01-01T06:00:00Z', '2000-01-01T08:00:00Z'],
      lagna: [
        { from: '2000-01-01T06:00:00Z', to: '2000-01-01T07:00:00Z', value: 0 },
        { from: '2000-01-01T07:00:00Z', to: '2000-01-01T08:00:00Z', value: 11 },
      ],
      planets: { Mars: { sign: 9 } },
    });
    const r = report(facts);
    expect(has(r, 'ruchaka')).toBe(false);
    expect(r.timeDependent.map((f) => f.key)).toContain('ruchaka');
  });
});

describe('Nehru (review fixture), checked by hand from the D1 positions', () => {
  // Cancer lagna. Sun Scorpio (5), Moon Cancer (1), Mars Virgo (3), Mercury Libra (4),
  // Jupiter Sagittarius (6), Venus Libra (4), Saturn Leo (2), Rahu Gemini (12), Ketu Sagittarius (6).
  // Lords: Moon 1; Sun 2; Mercury 3, 12; Venus 4, 11; Mars 5, 10; Jupiter 6, 9; Saturn 7, 8.
  // - Malavya: Venus in its own Libra, the 4th from the lagna and from the Moon (both frames).
  // - Sunapha: Saturn in Leo, the 2nd from the Moon; the 12th (Gemini) holds only Rahu.
  // - Ubhayachari: Jupiter in the 2nd from the Sun (Sagittarius), Mercury and Venus in the 12th (Libra).
  // - Yogakaraka: Mars owns the 5th and the 10th (placed in the 3rd).
  // - Harsha: the 6th lord Jupiter in the 6th.
  // - No Gajakesari (Jupiter 6th from the Moon), no raja yoga (the Moon, Venus and Mars are the only
  //   kendra/trikona lords free of 6/8/12 and are neither together, in mutual aspect nor exchanged),
  //   no dhana yoga, no exchange, no debilitated graha.
  // - Damini (BPHS 35.16, sankhya): the seven grahas fill six signs (Cancer, Leo, Virgo, Libra,
  //   Scorpio, Sagittarius), and no dala or akriti nabhasa yoga holds.
  it('has exactly Malavya (both frames), Sunapha, Ubhayachari, Mars as yogakaraka and Harsha', () => {
    const full = report(reviewFacts('nehru'));
    expect(find(full, 'damini')?.group).toBe('nabhasa');
    const r = m6c(full);
    expect(keys(r)).toEqual(
      [
        'harsha',
        'malavya',
        'malavya-from-moon',
        'sunapha',
        'ubhayachari',
        'yogakaraka:Mars',
      ].sort(),
    );
    expect(r.timeDependent).toEqual([]);
    expect(find(r, 'yogakaraka:Mars')?.via).toEqual(['by lordship only']);
    expect(find(r, 'malavya')?.houses).toEqual([4]);
  });
});

describe('BPHS group C wiring (ADR 0027): yogaReport includes the three modules', () => {
  // Aries lagna. Moon, Mars and Saturn in Aries (1); Sun, Mercury, Jupiter and Venus in Libra (7).
  // - Nabhasa Sakata (35.10): all seven in houses 1 and 7, both occupied.
  // - Raja 39.41: the Moon and Venus in mutual drishti (7th from each other).
  // - Adhi (37.5) and lagna Adhi (Phaladipika 6.42): Mercury, Jupiter and Venus in the 7th from both.
  // - Pravrajya (79.2): four of the seven in Libra.
  // - Daridra 42.8: Mars, a malefic owning houses 1 and 8, in the lagna, aspected by Venus, lord of 2 and 7.
  it('returns a finding from each new group, with the shared finding shape', () => {
    const r = yogas('Aries 15', {
      Moon: 'Aries 20',
      Mars: 'Aries 5',
      Saturn: 'Aries 25',
      Sun: 'Libra 10',
      Mercury: 'Libra 12',
      Jupiter: 'Libra 14',
      Venus: 'Libra 16',
      Rahu: 'Gemini 3',
    });
    const groupOf = (key: string): string | undefined => find(r, key)?.group;
    expect(groupOf('sakata')).toBe('nabhasa');
    expect(groupOf('raja-moon-venus')).toBe('raja-extended');
    expect(groupOf('adhi')).toBe('adhi');
    expect(groupOf('lagna-adhi')).toBe('adhi');
    expect(groupOf('pravrajya:Libra')).toBe('pravrajya');
    expect(r.found.some((f) => f.id === 'daridra-malefic-lagna' && f.grahas.includes('Mars'))).toBe(
      true,
    );
    const ids = new Set(YOGA_DEFINITIONS.map((d) => d.id));
    for (const f of r.found) expect(ids.has(f.id)).toBe(true);
    const common = YOGA_DEFINITIONS.filter((d) => d.common === true).map((d) => d.id);
    expect(common).toContain('daridra-malefic-lagna');
    expect(common).not.toContain('raja-yoga');
  });
});
