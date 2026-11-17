/**
 * Neecha bhanga in the dignity families (docs/handoff/yogas-in-readings.md, unit U1, decision 1):
 * the shared yoga helpers (src/rules/yogas.ts) and the exceptions that cancel a classically
 * cancelled debilitation (PD 7.26). Every expectation is worked by hand from the sign tables and
 * PD 7.26 (the lord of the debilitation sign or of the exaltation sign in a kendra from the lagna
 * or the Moon), never read from the code.
 */
import { describe, expect, it } from 'vitest';
import type { Graha } from '@jyotir/engine';
import {
  PERSONALITY,
  MARRIAGE,
  RULES,
  evaluateDomain,
  factsView,
  snapshotAt,
} from '../src/index.js';
import type { DomainEvaluation, FamilyVerdict, RuleMatch } from '../src/index.js';
import { CAREER } from '../src/domain/specs/career.js';
import type { KarakaFamilyVerdict } from '../src/family/karakas.js';
import { classicalNeechaBhanga, strongYogaGraha, yogasOf } from '../src/rules/yogas.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

/** Libra lagna (kendras Libra, Cancer, Capricorn, Aries), the Moon in Aquarius. */
const LIBRA: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Sagittarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Leo 10',
    Mercury: 'Capricorn 5',
    Jupiter: 'Pisces 15',
    Venus: 'Scorpio 25',
    Saturn: 'Gemini 5',
    Rahu: 'Gemini 20',
  },
};
const withPlanets = (set: Partial<PositionSpec['planets']>): PositionSpec => ({
  lagna: LIBRA.lagna ?? null,
  planets: { ...LIBRA.planets, ...set },
});

const viewOf = (c: PositionSpec) => {
  const f = positionsChart(c);
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};

const ids = (ms: readonly RuleMatch[] | undefined): string[] => (ms ?? []).map((m) => m.ruleId);

function evaluate(spec: typeof CAREER, c: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(spec, RULES, positionsChart(c));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
function family(e: DomainEvaluation, fam: string, frame = 'lagna'): FamilyVerdict {
  const v = e.stated.families.find((x) => x.family === fam && x.frame === frame);
  if (!v) throw new Error(`no ${fam}/${frame}`);
  return v;
}

describe('yogas.ts helpers', () => {
  it('yogasOf reads the detector once per view', () => {
    const v = viewOf(LIBRA);
    expect(yogasOf(v)).toBe(yogasOf(v));
  });

  it('classicalNeechaBhanga: Saturn in Aries with Mars 7th and Venus 10th from the Moon', () => {
    // Saturn is debilitated in Aries; Mars (lord of Aries) in Leo and Venus (lord of Libra, its
    // exaltation sign) in Scorpio are the 7th and 10th from the Moon in Aquarius.
    const nb = classicalNeechaBhanga(viewOf(withPlanets({ Saturn: 'Aries 5' })), 'Saturn');
    expect([...(nb?.grahas ?? [])].sort()).toEqual(['Mars', 'Saturn', 'Venus']);
  });

  it('classicalNeechaBhanga: none when neither lord is in a kendra', () => {
    // Mars in Virgo (12th from the lagna, 8th from the Moon), Venus in Sagittarius (3rd, 11th).
    const v = viewOf(withPlanets({ Saturn: 'Aries 5', Mars: 'Virgo 10', Venus: 'Sagittarius 25' }));
    expect(classicalNeechaBhanga(v, 'Saturn')).toBeUndefined();
  });

  it('classicalNeechaBhanga: Mercury does not cancel its own debilitation', () => {
    // Mercury debilitated in Pisces (the 6th from Libra, the 2nd from Aquarius) is also the lord
    // of its exaltation sign Virgo; PD 7.26 reads another graha's support. Jupiter, the lord of
    // Pisces, in Leo is the 11th from the lagna and the 7th from the Moon: that cancels.
    const self = viewOf(withPlanets({ Mercury: 'Pisces 10', Jupiter: 'Sagittarius 10' }));
    expect(classicalNeechaBhanga(self, 'Mercury')).toBeUndefined();
    // Moon in Virgo puts Pisces in its 7th, a kendra: still no self-cancellation. Jupiter in Leo
    // is the 11th from the lagna and the 12th from the Moon.
    const selfKendra = viewOf(
      withPlanets({ Mercury: 'Pisces 10', Jupiter: 'Leo 10', Moon: 'Virgo 10' }),
    );
    expect(classicalNeechaBhanga(selfKendra, 'Mercury')).toBeUndefined();
    const byJupiter = viewOf(withPlanets({ Mercury: 'Pisces 10', Jupiter: 'Leo 10' }));
    expect([...(classicalNeechaBhanga(byJupiter, 'Mercury')?.grahas ?? [])].sort()).toEqual([
      'Jupiter',
      'Mercury',
    ]);
  });

  it('classicalNeechaBhanga: none for a graha that is not debilitated', () => {
    expect(classicalNeechaBhanga(viewOf(LIBRA), 'Saturn')).toBeUndefined();
  });

  it('strongYogaGraha: false in the 6th, 8th or 12th from the lagna', () => {
    // Jupiter in Pisces is the 6th from Libra.
    expect(strongYogaGraha(viewOf(LIBRA), 'Jupiter')).toBe(false);
  });

  it('strongYogaGraha: false when debilitated and not cancelled', () => {
    // Saturn in Aries (the 7th, a kendra) with Mars in Virgo and Venus in Sagittarius.
    const v = viewOf(withPlanets({ Saturn: 'Aries 5', Mars: 'Virgo 10', Venus: 'Sagittarius 25' }));
    expect(strongYogaGraha(v, 'Saturn')).toBe(false);
  });

  it('strongYogaGraha: false when combust', () => {
    // Mercury 2 degrees from the Sun in Sagittarius (the 3rd from Libra).
    const v = viewOf(withPlanets({ Mercury: 'Sagittarius 17' }));
    expect(v.planet('Mercury').combust).toBe(true);
    expect(strongYogaGraha(v, 'Mercury')).toBe(false);
  });

  it('strongYogaGraha: a node in a good house passes (no Shadbala for the nodes)', () => {
    // Rahu in Gemini is the 9th from Libra.
    expect(strongYogaGraha(viewOf(LIBRA), 'Rahu')).toBe(true);
  });

  it('strongYogaGraha: TIME_UNKNOWN without the lagna', () => {
    const r = strongYogaGraha(viewOf({ ...LIBRA, lagna: null }), 'Saturn');
    expect(r).not.toBe(true);
    expect(typeof r === 'object' && r.code).toBe('TIME_UNKNOWN');
  });
});

describe('a cancelled lord lets the placement rung decide', () => {
  // Libra lagna, its lord Venus debilitated in Virgo, the 12th house (BPHS 12.1a 'vyayago').
  it('uncancelled: the debilitation decides on the dignity rung', () => {
    // Mercury (lord of Virgo) in Sagittarius, Jupiter (lord of Pisces) in Pisces: no kendra.
    const e = evaluate(PERSONALITY, withPlanets({ Venus: 'Virgo 10', Mercury: 'Sagittarius 5' }));
    const f = family(e, 'bhavesh');
    expect(f.state).toBe('challenging');
    expect(f.because.map((m) => m.precedence)).toContain('dignity');
  });

  it('cancelled by Mercury in the 4th (PD 7.26): the 12th-house placement decides', () => {
    const e = evaluate(PERSONALITY, withPlanets({ Venus: 'Virgo 10' }));
    const f = family(e, 'bhavesh');
    expect(ids(f.overriddenBy)).toContain('personality.bhavesh.lord-debilitated-or-enemy');
    expect(ids(f.because)).toContain('personality.bhavesh.lord-in-dusthana');
    expect(f.because.filter((m) => m.precedence === 'dignity')).toEqual([]);
    expect(f.state).toBe('challenging');
  });
});

describe('V3/semantic/marriage/cancellation-1 (section 6.6), real positions', () => {
  // Libra lagna, the 7th lord Mars debilitated in Cancer (the 10th); Saturn, lord of Capricorn
  // (Mars's exaltation sign), in Libra, the 1st: a kendra, so the debilitation is cancelled.
  it('the neecha bhanga exception modifies the debilitation, which no longer decides', () => {
    const e = evaluate(MARRIAGE, withPlanets({ Mars: 'Cancer 10', Saturn: 'Libra 5' }));
    const f = family(e, 'bhavesh');
    const nb = f.because.find((m) => m.ruleId === 'marriage.bhavesh.7th-lord-neecha-bhanga');
    expect(nb?.direction).toBe('modifies');
    expect(nb?.precedence === 'exception' && nb.exceptionOf).toBe(
      'marriage.bhavesh.7th-lord-debilitated-or-enemy@1',
    );
    expect(ids(f.overriddenBy)).toEqual(['marriage.bhavesh.7th-lord-debilitated-or-enemy']);
    expect(f.because.filter((m) => m.precedence === 'dignity')).toEqual([]);
  });

  it('contrast: Saturn in Gemini (9th, 5th from the Moon) leaves the debilitation deciding', () => {
    const e = evaluate(MARRIAGE, withPlanets({ Mars: 'Cancer 10' }));
    const f = family(e, 'bhavesh');
    expect(ids(f.because)).toContain('marriage.bhavesh.7th-lord-debilitated-or-enemy');
    expect(f.state).toBe('challenging');
  });
});

describe('per karaka: a cancellation removes only its own karaka match', () => {
  // Career, karakas the Sun, Mercury, Jupiter and Saturn. Saturn debilitated in Aries is cancelled
  // (Mars 7th from the Moon, Venus in Libra, the 1st); Mercury debilitated in Pisces is not
  // (Jupiter, lord of Pisces, in Gemini: 9th from the lagna, 5th from the Moon; Mercury, its own
  // exaltation lord, in Pisces: 6th, 2nd).
  const e = evaluate(
    CAREER,
    withPlanets({
      Saturn: 'Aries 5',
      Mercury: 'Pisces 5',
      Jupiter: 'Gemini 13',
      Venus: 'Libra 7',
    }),
  );
  const slot = (g: Graha) => {
    const v = (family(e, 'karaka') as KarakaFamilyVerdict).karakas.find((x) => x.graha === g);
    if (!v) throw new Error(`no karaka slot ${g}`);
    return v.verdict;
  };

  it("Saturn's debilitation is overridden by its cancellation", () => {
    expect(ids(slot('Saturn').overriddenBy)).toContain('career.karaka.debilitated-or-enemy');
    expect(ids(slot('Saturn').because)).toContain('career.karaka.neecha-bhanga');
  });

  it("Mercury's debilitation stands", () => {
    expect(ids(slot('Mercury').because)).toContain('career.karaka.debilitated-or-enemy');
    expect(ids(slot('Mercury').because)).not.toContain('career.karaka.neecha-bhanga');
    expect(slot('Mercury').state).toBe('challenging');
  });
});

describe('the Moon is never a kendra from itself (Moon frame)', () => {
  // Aries lagna (kendras Aries, Cancer, Libra, Capricorn). Mars debilitated in Cancer: the lord of
  // Cancer is the Moon, the lord of Capricorn (Mars's exaltation sign) is Saturn.
  const ARIES: PositionSpec = {
    lagna: 'Aries 10',
    planets: {
      Sun: 'Leo 10',
      Moon: 'Gemini 20',
      Mars: 'Cancer 5',
      Mercury: 'Virgo 5',
      Jupiter: 'Taurus 15',
      Venus: 'Libra 25',
      Saturn: 'Leo 15',
      Rahu: 'Aquarius 20',
    },
  };
  const aries = (set: Partial<PositionSpec['planets']>): PositionSpec => ({
    lagna: ARIES.lagna ?? null,
    planets: { ...ARIES.planets, ...set },
  });

  it('Moon in Gemini (3rd from the lagna), Saturn in Leo (5th; 3rd from the Moon): not cancelled', () => {
    const v = viewOf(ARIES);
    expect(v.planet('Mars').dignity).toBe('debilitated');
    expect(classicalNeechaBhanga(v, 'Mars')).toBeUndefined();
    expect(yogasOf(v).some((f) => f.key === 'neecha-bhanga-popular:Mars')).toBe(false);
  });

  it('durudhara with Mars (debilitated, uncancelled) on one side does not match', () => {
    // Moon in Gemini: Mars in Cancer is the 2nd from it, Jupiter in Taurus the 12th.
    const v = viewOf(ARIES);
    expect(yogasOf(v).some((f) => f.id === 'durudhara')).toBe(true);
    const rule = RULES.find((r) => r.id === 'personality.yoga.durudhara');
    expect(ids(rule?.evaluate(v, 'lagna') as RuleMatch[] | undefined)).toEqual([]);
  });

  it('durudhara with a combust flanker (Mercury 6 degrees from the Sun) does not match', () => {
    // Moon in Aries; Sun Taurus 10 and Mercury Taurus 16 (2nd from the Moon), Venus in Pisces
    // (12th). Mercury is within 14 degrees of the Sun, so it is combust.
    const v = viewOf(
      aries({
        Moon: 'Aries 20',
        Sun: 'Taurus 10',
        Mercury: 'Taurus 16',
        Venus: 'Pisces 10',
        Mars: 'Leo 5',
        Jupiter: 'Leo 10',
        Saturn: 'Virgo 5',
      }),
    );
    expect(v.planet('Mercury').combust).toBe(true);
    expect(yogasOf(v).some((f) => f.id === 'durudhara')).toBe(true);
    const rule = RULES.find((r) => r.id === 'personality.yoga.durudhara');
    const out = rule?.evaluate(v, 'lagna');
    expect(Array.isArray(out) ? out.length : -1).toBe(0);
  });

  it('Moon in Libra (the 7th from the lagna, a kendra) still cancels it', () => {
    const nb = classicalNeechaBhanga(viewOf(aries({ Moon: 'Libra 20' })), 'Mars');
    expect([...(nb?.grahas ?? [])].sort()).toEqual(['Mars', 'Moon']);
  });
});
