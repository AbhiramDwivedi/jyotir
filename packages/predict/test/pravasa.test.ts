/**
 * Living or working away from home (decision-tables.md section 11.7). Every expectation is
 * worked by hand from the sign tables, graha drishti (every graha the 7th; Mars also the 4th
 * and 8th, Jupiter the 5th and 9th, Saturn the 3rd and 10th) and the verses as the owner ruled
 * (2026-11): multi-condition verses are joint; the aspect of 23.11/23.12 may fall on the 12th
 * sign or on its lord. Nothing is read from the code's own output.
 *
 * Aries lagna throughout unless stated: 2nd Taurus, 6th Virgo (lord Mercury), 9th Sagittarius
 * and 12th Pisces (both ruled by Jupiter), 10th Capricorn, 11th Aquarius (lord Saturn).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Graha, IsoUtc, Period } from '@jyotir/engine';
import { termUses } from '../src/report/content.js';
import {
  factsView,
  glossary,
  pravasaNatal,
  pravasaPeriodHits,
  pravasaPopular,
  snapshotAt,
} from '../src/index.js';
import type { FactsView } from '../src/index.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

type Planets = PositionSpec['planets'];

/**
 * A quiet base: Sun Leo, Moon Scorpio (100 degrees ahead of the Sun: waxing, a benefic),
 * Mercury Gemini, Venus Gemini, Mars Capricorn, Jupiter Aquarius, Saturn Libra, Rahu Gemini
 * (Ketu Sagittarius). No natal rule of 11.7.2 holds: the 12th lord Jupiter is alone and
 * nothing is in Pisces; the 6th lord Mercury is in the 3rd; the 11th lord Saturn in the 7th;
 * the Sun, Moon and Mercury are in fixed or dual signs, so no Rajju.
 */
const BASE: Planets = {
  Sun: 'Leo 10',
  Moon: 'Scorpio 20',
  Mercury: 'Gemini 5',
  Venus: 'Gemini 15',
  Mars: 'Capricorn 10',
  Jupiter: 'Aquarius 10',
  Saturn: 'Libra 10',
  Rahu: 'Gemini 20',
};

const view = (planets: Partial<Planets>, lagna = 'Aries 10'): FactsView => {
  const f = positionsChart({ lagna, planets: { ...BASE, ...planets } });
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};

const T = (s: string): IsoUtc => s as IsoUtc;
const period = (level: 'MD' | 'AD', lord: Graha, parent?: Graha): Period => ({
  level,
  lord,
  start: { earliest: T('2030-01-01T00:00:00Z'), latest: T('2030-01-01T00:00:00Z') },
  end: { earliest: T('2032-01-01T00:00:00Z'), latest: T('2032-01-01T00:00:00Z') },
  parentLords: parent === undefined ? [] : [parent],
});

const ids = (v: FactsView): string[] => pravasaNatal(v).findings.map((f) => f.id);
const hits = (v: FactsView, p: Period): string[] =>
  pravasaPeriodHits(v, p, pravasaNatal(v)).map((h) => `${h.row}:${h.tone}`);

describe('natal rules (section 11.7.2)', () => {
  it('the base chart fires none: PRV-97', () => {
    const n = pravasaNatal(view({}));
    expect(n.findings).toEqual([]);
    expect(n.state).toBe('none');
    expect(n.row).toBe('PRV-97');
  });

  it('no birth time: PRV-00, and no period is read', () => {
    const f = positionsChart({ lagna: null, planets: BASE });
    const v = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
    expect(pravasaNatal(v).row).toBe('PRV-00');
    expect(pravasaPeriodHits(v, period('MD', 'Mercury'), pravasaNatal(v))).toEqual([]);
  });

  // 23.11: Jupiter (12th lord) in Pisces with Saturn, so a malefic joins the lord and a malefic
  // is in the 12th; Mars in Virgo aspects Pisces (its 7th) and Jupiter there.
  const AFFLICTED: Partial<Planets> = {
    Jupiter: 'Pisces 10',
    Saturn: 'Pisces 20',
    Mars: 'Virgo 10',
  };
  it('23.11 fires when all three conditions hold', () => {
    const n = pravasaNatal(view(AFFLICTED));
    expect(n.findings.map((f) => f.id)).toEqual(['12th-afflicted']);
    expect(n.findings[0]?.lord).toBe('Jupiter');
    expect(n.state).toBe('neutral');
    expect(n.row).toBe('PRV-02');
  });
  it('23.11 is joint: two conditions without the malefic aspect do not fire', () => {
    // Mars in Gemini aspects Virgo, Sagittarius and Capricorn; no malefic aspects Pisces or
    // Jupiter (the Sun in Leo aspects Aquarius; Saturn in Pisces aspects Taurus, Virgo, Sag).
    expect(ids(view({ ...AFFLICTED, Mars: 'Gemini 10' }))).not.toContain('12th-afflicted');
  });
  it('23.11 is joint: no malefic in the 12th does not fire', () => {
    // Saturn moved to Libra: Jupiter is alone in Pisces, so no malefic joins the lord and none
    // is in the 12th, though Mars still aspects both.
    expect(ids(view({ ...AFFLICTED, Saturn: 'Libra 10' }))).not.toContain('12th-afflicted');
  });
  it('23.11 accepts the malefic aspect on the 12th lord alone (owner, "either")', () => {
    // Jupiter (12th lord) in Taurus with the Sun; Saturn in Pisces (a malefic in the 12th)
    // aspects Taurus by its 3rd, Mars in Scorpio aspects Taurus by its 7th; no malefic aspects
    // Pisces (Mars: Aquarius, Taurus, Gemini; Sun: Scorpio; Saturn does not aspect its own sign;
    // Rahu in Leo, Ketu in Aquarius). The Moon in Cancer is 50 degrees ahead of the Sun: waxing.
    const v = view({
      Sun: 'Taurus 20',
      Moon: 'Cancer 10',
      Mercury: 'Gemini 5',
      Venus: 'Gemini 15',
      Jupiter: 'Taurus 10',
      Saturn: 'Pisces 20',
      Mars: 'Scorpio 10',
      Rahu: 'Leo 10',
    });
    expect(v.aspectorsOfSign(11).filter((g) => v.nature(g) === 'malefic')).toEqual([]);
    expect(ids(v)).toContain('12th-afflicted');
  });

  // 23.12: Jupiter (12th lord) in Pisces, its own and a benefic's sign; Venus in Pisces; Mercury
  // alone in Virgo aspects Pisces.
  const BENEFIC: Partial<Planets> = {
    Jupiter: 'Pisces 10',
    Venus: 'Pisces 20',
    Mercury: 'Virgo 10',
    Mars: 'Gemini 10',
    Saturn: 'Capricorn 10',
  };
  it('23.12 fires when all three conditions hold', () => {
    expect(ids(view(BENEFIC))).toEqual(['12th-benefic']);
  });
  it('23.12 is joint: without the benefic aspect it does not fire', () => {
    // Mercury in Libra aspects Aries; the Moon in Scorpio aspects Taurus; Venus in Pisces
    // aspects Virgo: no benefic aspects Pisces or Jupiter.
    expect(ids(view({ ...BENEFIC, Mercury: 'Libra 10' }))).not.toContain('12th-benefic');
  });
  it('23.12 needs the 12th lord in a benefic sign', () => {
    // Jupiter moved to Leo (the Sun's sign); Venus still in Pisces, Mercury still aspecting it.
    expect(ids(view({ ...BENEFIC, Jupiter: 'Leo 20' }))).not.toContain('12th-benefic');
  });

  it('24.62: the 6th lord (Mercury) in the 2nd (Taurus) supports: PRV-01', () => {
    const n = pravasaNatal(view({ Mercury: 'Taurus 10' }));
    expect(n.findings.map((f) => f.id)).toEqual(['6th-lord-in-2nd']);
    expect(n.state).toBe('supports');
    expect(n.row).toBe('PRV-01');
  });
  it('24.70: the 6th lord (Mercury) in the 10th (Capricorn) supports', () => {
    expect(ids(view({ Mercury: 'Capricorn 20' }))).toEqual(['6th-lord-in-10th']);
  });
  it('24.126: the 11th lord (Saturn) in the 6th (Virgo) is neutral', () => {
    const n = pravasaNatal(view({ Saturn: 'Virgo 10' }));
    expect(n.findings.map((f) => f.id)).toEqual(['11th-lord-in-6th']);
    expect(n.state).toBe('neutral');
  });
  it('a supporting and a neutral rule together read neutral', () => {
    expect(pravasaNatal(view({ Mercury: 'Taurus 10', Saturn: 'Virgo 10' })).state).toBe('neutral');
  });

  // Rajju (BPHS 35.18): all seven from the Sun to Saturn in movable signs.
  const RAJJU: Partial<Planets> = {
    Sun: 'Aries 10',
    Moon: 'Cancer 20',
    Mercury: 'Aries 20',
    Venus: 'Capricorn 5',
    Mars: 'Capricorn 10',
    Jupiter: 'Cancer 5',
    Saturn: 'Libra 10',
  };
  it('Rajju fires with all seven in movable signs, and supports', () => {
    const n = pravasaNatal(view(RAJJU));
    expect(n.findings.map((f) => f.id)).toContain('rajju');
    expect(n.findings.find((f) => f.id === 'rajju')?.tone).toBe('supports');
  });
  it('Rajju does not fire with one of the seven in a fixed sign', () => {
    expect(ids(view({ ...RAJJU, Saturn: 'Taurus 10' }))).not.toContain('rajju');
  });
});

describe('mahadasha rows of BPHS 47 (section 11.7.3)', () => {
  it('Sun 47.12-13 (alternatives): in the 6th fires, caution', () => {
    expect(hits(view({ Sun: 'Virgo 10', Moon: 'Capricorn 20' }), period('MD', 'Sun'))).toEqual([
      'Sun:caution',
    ]);
  });
  it('Sun 47.12-13: alone in Leo, with no node or bad-house lord, does not fire', () => {
    expect(hits(view({}), period('MD', 'Sun'))).toEqual([]);
  });

  // 47.12 is a list of seven locatives; 6th, 8th and 12th cannot hold together, so the list is
  // read as alternatives. Each condition alone fires; 'samyute' is joined (same sign), not aspect.
  const sun = (p: Partial<Planets>): string[] => hits(view(p), period('MD', 'Sun'));
  it('Sun 47.12: debilitated alone (Libra, the 7th, Saturn moved out) fires', () => {
    expect(sun({ Sun: 'Libra 10', Saturn: 'Taurus 10' })).toEqual(['Sun:caution']);
  });
  it('Sun 47.12: in the 8th (Scorpio) fires; in the 12th (Pisces) fires', () => {
    expect(sun({ Sun: 'Scorpio 5', Moon: 'Pisces 20' })).toEqual(['Sun:caution']);
    expect(sun({ Sun: 'Pisces 5' })).toEqual(['Sun:caution']);
  });
  it('Sun 47.12: joined by Saturn (lord of 10 and 11, a malefic) fires', () => {
    expect(sun({ Saturn: 'Leo 20' })).toEqual(['Sun:caution']);
  });
  it('Sun 47.12: joined by Rahu fires', () => {
    expect(sun({ Rahu: 'Leo 20' })).toEqual(['Sun:caution']);
  });
  it('Sun 47.12: joined by Jupiter, a benefic but lord of the 12th (Aries lagna), fires', () => {
    expect(sun({ Jupiter: 'Leo 20' })).toEqual(['Sun:caution']);
  });
  it('Sun 47.12: joined by the waning Moon (BPHS 3.11) fires; by the waxing Moon does not', () => {
    expect(sun({ Moon: 'Leo 5' })).toEqual(['Sun:caution']);
    expect(sun({ Moon: 'Leo 20' })).toEqual([]);
  });
  it('Sun 47.12: only aspected by Saturn (7th from Aquarius), not joined, does not fire', () => {
    expect(sun({ Saturn: 'Aquarius 20' })).toEqual([]);
  });

  // 47.66 'papagrahayute drishte': joined with or aspected by a malefic (BPHS 3.11 malefics,
  // the Sun included); full graha drishti.
  const mer = (p: Partial<Planets>): string[] => hits(view(p), period('MD', 'Mercury'));
  it('Mercury 47.66: aspected by Mars alone (7th from Sagittarius) fires', () => {
    expect(mer({ Rahu: 'Leo 25', Mars: 'Sagittarius 10' })).toEqual(['Mercury:caution']);
  });
  it('Mercury 47.66: joined by the Sun, a malefic of BPHS 3.11, fires', () => {
    expect(mer({ Rahu: 'Leo 25', Sun: 'Gemini 1' })).toEqual(['Mercury:caution']);
  });
  it('Mercury 47.66: joined by the waning Moon fires; by the waxing Moon does not', () => {
    expect(mer({ Rahu: 'Leo 25', Moon: 'Gemini 25' })).toEqual(['Mercury:caution']);
    expect(mer({ Rahu: 'Leo 25', Sun: 'Taurus 1', Moon: 'Gemini 25' })).toEqual([]);
  });
  it('Mercury 47.65-66: joined by Saturn fires, caution', () => {
    expect(hits(view({ Saturn: 'Gemini 25', Rahu: 'Leo 25' }), period('MD', 'Mercury'))).toEqual([
      'Mercury:caution',
    ]);
  });
  it('Mercury 47.65-66: with only benefics and no malefic aspect does not fire', () => {
    // Mercury and Venus in Gemini, Rahu moved to Leo. Aspects on Gemini: Saturn in Libra
    // (3rd Sag, 7th Aries, 10th Cancer), Mars in Capricorn (Aries, Cancer, Leo), the Sun and
    // Rahu in Leo (Aquarius), Ketu in Aquarius (Leo): no malefic's aspect falls on Gemini.
    expect(hits(view({ Rahu: 'Leo 25' }), period('MD', 'Mercury'))).toEqual([]);
  });

  it('Rahu 47.35-38: in Taurus fires, supports; in Gemini does not', () => {
    expect(hits(view({ Rahu: 'Taurus 10' }), period('MD', 'Rahu'))).toEqual(['Rahu:supports']);
    expect(hits(view({}), period('MD', 'Rahu'))).toEqual([]);
  });

  // Mars 47.28-30, joint: exalted in Capricorn (the 10th, a kendra), aspected by Jupiter in
  // Cancer (its 7th).
  const MARS: Partial<Planets> = { Jupiter: 'Cancer 10' };
  it('Mars 47.28-30 fires when dignity, house and benefic aspect all hold', () => {
    expect(hits(view(MARS), period('MD', 'Mars'))).toEqual(['Mars:supports']);
  });
  it('Mars 47.28-30 is joint: no benefic aspect, no row', () => {
    // Jupiter in Leo aspects Sagittarius, Aquarius, Aries; the Moon in Scorpio Taurus; Mercury
    // and Venus in Gemini Sagittarius.
    expect(hits(view({ Jupiter: 'Leo 20' }), period('MD', 'Mars'))).toEqual([]);
  });
  it('Mars 47.28-30 is joint: Capricorn as the 6th (Leo lagna), no row', () => {
    expect(hits(view(MARS, 'Leo 10'), period('MD', 'Mars'))).toEqual([]);
  });

  // Ketu 47.71-73, joint: Rahu in Capricorn puts Ketu in Cancer (the 4th, the Moon's sign),
  // and Jupiter in Capricorn aspects Cancer.
  it('Ketu 47.71-73 fires when house, benefic sign and benefic aspect all hold', () => {
    const v = view({ Rahu: 'Capricorn 10', Jupiter: 'Capricorn 20', Mars: 'Gemini 10' });
    expect(hits(v, period('MD', 'Ketu'))).toEqual(['Ketu:supports']);
  });
  it('Ketu 47.71-73 is joint: in Leo (a trikona, the Sun sign), no row', () => {
    const v = view({ Rahu: 'Aquarius 10', Jupiter: 'Aquarius 20', Mars: 'Gemini 10' });
    expect(hits(v, period('MD', 'Ketu'))).toEqual([]);
  });
  it('Ketu 47.71-73 is joint: in Cancer with no benefic aspect, no row', () => {
    // Jupiter in Taurus aspects Virgo, Scorpio, Capricorn; nothing benefic aspects Cancer.
    const v = view({ Rahu: 'Capricorn 10', Jupiter: 'Taurus 10', Mars: 'Gemini 10' });
    expect(hits(v, period('MD', 'Ketu'))).toEqual([]);
  });
});

describe('antardasha rows of BPHS 52-60 (section 11.7.3)', () => {
  it('Rahu-Sun 55.66: the Sun 5th from Rahu supports; 55.64: 6th from Rahu, caution', () => {
    expect(
      hits(view({ Sun: 'Libra 10', Moon: 'Capricorn 20' }), period('AD', 'Sun', 'Rahu')),
    ).toEqual(['Rahu-Sun-55.66:supports']);
    expect(
      hits(view({ Sun: 'Scorpio 10', Moon: 'Aquarius 20' }), period('AD', 'Sun', 'Rahu')),
    ).toEqual(['Rahu-Sun-55.64:caution']);
  });
  it('an AD row reads only its own mahadasha', () => {
    expect(
      hits(view({ Sun: 'Libra 10', Moon: 'Capricorn 20' }), period('AD', 'Sun', 'Venus')),
    ).toEqual([]);
  });
  it('Mercury-Ketu 58.7: Ketu with the yogakaraka (Saturn, Taurus lagna, BPHS 34) in a kendra from Mercury', () => {
    // Taurus lagna: Saturn rules the 9th and 10th. Mercury and Ketu in Aries (Rahu Libra).
    const at = { Mercury: 'Aries 5', Rahu: 'Libra 10', Sun: 'Aries 25', Moon: 'Cancer 20' };
    expect(
      hits(view({ ...at, Saturn: 'Aries 15' }, 'Taurus 10'), period('AD', 'Ketu', 'Mercury')),
    ).toContain('Mercury-Ketu-58.7:supports');
    expect(
      hits(view({ ...at, Saturn: 'Pisces 15' }, 'Taurus 10'), period('AD', 'Ketu', 'Mercury')),
    ).toEqual([]);
  });
  it('Moon-Jupiter 53.29: Jupiter 8th from the Moon, caution', () => {
    // The Moon in Scorpio, Jupiter in Gemini: Gemini is the 8th from Scorpio.
    expect(hits(view({ Jupiter: 'Gemini 25' }), period('AD', 'Jupiter', 'Moon'))).toEqual([
      'Moon-Jupiter-53.29:caution',
    ]);
    // Jupiter in Aquarius is the 4th from Scorpio.
    expect(hits(view({}), period('AD', 'Jupiter', 'Moon'))).toEqual([]);
  });
});

describe('the lord a natal rule names (section 11.7.3, editorial)', () => {
  it("the 6th lord's period is read when 24.62 fires, with its tone", () => {
    const v = view({ Mercury: 'Taurus 10' });
    const h = pravasaPeriodHits(v, period('MD', 'Mercury'), pravasaNatal(v));
    expect(h.find((x) => x.rule === 'dasha-of-indicator')).toMatchObject({
      tone: 'supports',
      lordOf: 6,
    });
  });
  it('no natal rule: no indicator', () => {
    const v = view({});
    expect(
      pravasaPeriodHits(v, period('MD', 'Jupiter'), pravasaNatal(v)).filter(
        (x) => x.rule === 'dasha-of-indicator',
      ),
    ).toEqual([]);
  });
});

describe('popular tradition (section 11.7.5)', () => {
  it('the 12th lord in the 12th', () => {
    // Aries: Jupiter in Pisces. Rahu in Gemini (3rd), Jupiter rules both 9th and 12th and is not
    // in the 9th; movable: only Aries of Aries, Pisces, Virgo (Mars), Pisces (Jupiter).
    expect(pravasaPopular(view({ Jupiter: 'Pisces 10', Mars: 'Virgo 10' }))).toEqual([
      '12th-lord-foreign-settlement',
    ]);
  });
  it('Rahu in the 9th, and three movable of lagna, 12th, and their lords', () => {
    // Cancer lagna (movable); 12th Gemini; lagna lord Moon in Libra (movable); 12th lord
    // Mercury in Capricorn (movable): three. Rahu in Pisces, the 9th from Cancer.
    const v = view(
      { Moon: 'Libra 10', Mercury: 'Capricorn 5', Rahu: 'Pisces 10', Mars: 'Taurus 10' },
      'Cancer 10',
    );
    expect(pravasaPopular(v)).toEqual(['rahu-foreign', 'movable-signs']);
  });
  it('the 9th lord with the 12th lord', () => {
    // Taurus lagna: 9th lord Saturn, 12th lord Mars, both in Aquarius (the 10th).
    const v = view({ Saturn: 'Aquarius 10', Mars: 'Aquarius 20', Rahu: 'Leo 10' }, 'Taurus 10');
    expect(pravasaPopular(v)).toContain('9th-long-journeys');
  });
  it('the base chart has none', () => {
    expect(pravasaPopular(view({}))).toEqual([]);
  });
});

describe('the career verdict is untouched (owner ruling)', () => {
  it('no career spec or domain module reads the away-from-home rules', () => {
    const dir = new URL('../src/domain/', import.meta.url);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) =>
      f.endsWith('.ts'),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/pravasa/i);
  });
});

describe('glossary coverage of the away-from-home text (section 11.7)', () => {
  // Every technical word the block uses (classical and popular texts) has a glossary entry.
  const TECH =
    /\b(kendras?|trikonas?|dusthanas?|mahadashas?|antardashas?|yogakarakas?|rajju|pravasa|movable|nodes?|rahu|ketu|malefics?|benefics?|aspect\w*|debilitat\w*|exalt\w*|moolatrikona|own sign|lords? of (?:your|the|its) \w+|(?:its|their) lords?|lagna)\b/gi;
  const texts = (
    JSON.parse(
      readFileSync(new URL('../content/en/career/pravasa.json', import.meta.url), 'utf8'),
    ) as { entries: { text: string }[] }
  ).entries.map((e) => e.text);
  const patterns = glossary('en').flatMap((g) => g.match.map((m) => new RegExp(`^(?:${m})$`, 'i')));
  it('each technical word in the pravasa content is matched by a glossary entry', () => {
    const words = new Set(texts.flatMap((t) => [...t.matchAll(TECH)].map((m) => m[0])));
    expect(words.size).toBeGreaterThan(10);
    const missing = [...words].filter((w) => !patterns.some((re) => re.test(w)));
    expect(missing).toEqual([]);
  });
  it('the new entries exist: dusthana, yogakaraka, movable, Rajju, pravasa', () => {
    const ids = new Set(glossary('en').map((g) => g.id));
    for (const id of ['dusthana', 'yogakaraka', 'movable', 'rajju', 'pravasa'])
      expect(ids.has(`glossary.${id}`), id).toBe(true);
  });
  it('termUses marks the pravasa technical words', () => {
    const [uses = []] = termUses('en', [
      'joined by a malefic, a node or a yogakaraka, in a kendra; the Rajju yoga, movable signs',
    ]);
    expect(uses.map((u) => u.id)).toEqual([
      'glossary.benefic-malefic',
      'glossary.rahu-ketu',
      'glossary.yogakaraka',
      'glossary.kendra',
      'glossary.rajju',
      'glossary.movable',
    ]);
  });
});
