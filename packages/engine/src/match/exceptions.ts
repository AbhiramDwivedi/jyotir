/**
 * Ashtakoota exceptions (parihara) located in Muhurta Chintamani, vivaha prakarana
 * (e-text: github.com/sanskrit/raw_etexts @1ee0342b, jyotiSham/muhurta_chintamani.md).
 * Each exception is a separate cited finding attached to its koota. The raw dosha and the
 * 36-point score stay as they are; an exception only says the dosha is cancelled.
 *
 * Only what the located verses state is implemented. The Sanskrit, our translation, the
 * readings chosen where the text is ambiguous, and the exceptions searched for but NOT
 * LOCATED are in docs/handoff/M2b.md section 3.
 */
import type { KootaInputs, SignIndex } from '../contracts.js';
import { SIGN_LORDS } from '../chart/tables.js';
import { lordsFriendly, type RawKoota } from './kootas.js';
import type { KootaName } from './tables.js';

/** Ashtakoota input of one partner; the Moon's navamsa sign is optional (MC 6.33). */
export type MatchPartner = KootaInputs & { readonly moonNavamsa?: SignIndex };

export interface ExceptionSource {
  readonly text: 'Muhurta Chintamani';
  readonly locator: string; // e.g. "MC 6.32"
  readonly etext: string; // e-text file and lines
}

export interface KootaException {
  readonly id: string;
  readonly koota: KootaName;
  readonly effect: 'dosha-cancelled';
  readonly condition: string; // what held, in English
  readonly source: ExceptionSource;
  readonly tradition: 'classical';
  readonly reviewStatus: 'draft';
  /** Present when the implementation rests on an editorial reading of an ambiguous verse. */
  readonly reading?: EditorialReading;
}

/** An editorial reading of the Sanskrit, open for review (docs/handoff/M2b.md section 3.1). */
export interface EditorialReading {
  readonly editorial: true;
  readonly note: string;
}

/** An exception whose verse was located but which could not be evaluated for this pair. */
export interface UnevaluatedException {
  readonly id: string;
  readonly koota: KootaName;
  readonly reason: string;
  readonly code: 'FACT_NOT_COMPUTED';
  readonly source: ExceptionSource;
}

const ETEXT = 'sanskrit/raw_etexts@1ee0342b jyotiSham/muhurta_chintamani.md';
const src = (locator: string, lines: string): ExceptionSource => ({
  text: 'Muhurta Chintamani',
  locator,
  etext: `${ETEXT} L${lines}`,
});
const MC_6_32 = src('MC 6.32', '781-785');
const MC_6_33 = src('MC 6.33', '786-787');
const MC_6_35 = src('MC 6.35', '793-795');

interface Ctx {
  readonly g: MatchPartner;
  readonly b: MatchPartner;
  readonly raw: Readonly<Record<KootaName, RawKoota>>;
}

interface ExceptionRule {
  readonly id: string;
  readonly kootas: readonly KootaName[];
  readonly source: ExceptionSource;
  readonly reading?: EditorialReading;
  /**
   * The condition text when the exception holds for this koota, else undefined (also when the
   * clause does not apply). `prior` are the ids already found for this koota, in rule order.
   */
  readonly test: (
    c: Ctx,
    koota: KootaName,
    prior: readonly string[],
  ) => string | undefined | { unevaluated: string };
}

const nadiPure = (c: Ctx): boolean => !c.raw.Nadi.dosha;

export const EXCEPTION_RULES: readonly ExceptionRule[] = [
  {
    // "pariṇayas tv ekādhipatye śubhaḥ"
    id: 'mc6.32-bhakoot-same-lord',
    kootas: ['Bhakoot'],
    source: MC_6_32,
    reading: {
      editorial: true,
      note:
        'the condition yadi (nāḍyṛkṣaśuddhi) is read as governing only the friendship clause ' +
        '(atho … api … yadi), so one lord cancels without it; attaching yadi to ekādhipatya as ' +
        'well would also require no Nadi dosha',
    },
    test: ({ g, b }) =>
      g.rashiLord === b.rashiLord
        ? `both Moon signs have one lord (${g.rashiLord}): ekādhipatya`
        : undefined,
  },
  {
    // "atho rāśīśvarasauhṛde 'pi gadito nāḍyṛkṣaśuddhir yadi"
    id: 'mc6.32-bhakoot-friendly-lords',
    kootas: ['Bhakoot'],
    source: MC_6_32,
    reading: {
      editorial: true,
      note:
        'nāḍyṛkṣaśuddhi is read as "the nakshatras are not of one nadi", i.e. no Nadi dosha; ' +
        'a dvandva reading (nadi purity and nakshatra/tara purity) would add a tara condition',
    },
    test: (c) =>
      c.g.rashiLord !== c.b.rashiLord && lordsFriendly(c.g.rashiLord, c.b.rashiLord) && nadiPure(c)
        ? `rashi lords ${c.g.rashiLord} and ${c.b.rashiLord} are mutual friends and there is no Nadi dosha`
        : undefined,
  },
  {
    // "anyarkṣe 'ṃśapayor balitvasakhite nāḍyṛkṣaśuddhau tathā": needs navamsa-lord strength.
    // Not applicable (no finding) under Nadi dosha (the clause requires nāḍyṛkṣaśuddhau) or when
    // the one-lord / friendly-lord clause already cancelled (anya = otherwise).
    id: 'mc6.32-bhakoot-navamsa-lords',
    kootas: ['Bhakoot'],
    source: MC_6_32,
    test: (c, _koota, prior) =>
      !nadiPure(c) ||
      prior.includes('mc6.32-bhakoot-same-lord') ||
      prior.includes('mc6.32-bhakoot-friendly-lords')
        ? undefined
        : {
            unevaluated:
              'needs the strength (balitva) of the Moon-navamsa lords, which is not computed before Shadbala (M5)',
          },
  },
  {
    // "tārāśuddhivaśena rāśivaśatābhāve"
    id: 'mc6.32-vashya-tara',
    kootas: ['Vashya'],
    source: MC_6_32,
    reading: {
      editorial: true,
      note:
        'tārāśuddhi is read as both taras auspicious (Tara 3/3); the clause is attached to Vashya ' +
        '(rāśivaśatābhāve) although the verse opens with prokte duṣṭabhakūṭake, so it may be meant ' +
        'only within an evil bhakoot; here it applies whatever the bhakoot',
    },
    test: ({ raw }) =>
      raw.Tara.score === raw.Tara.max ? 'no vashya, but both taras are auspicious' : undefined,
  },
  {
    // "maitryāṃ rāśisvāminor ... syād gaṇānāṃ na doṣaḥ"
    id: 'mc6.33-gana-friendly-lords',
    kootas: ['Gana'],
    source: MC_6_33,
    test: ({ g, b }) =>
      lordsFriendly(g.rashiLord, b.rashiLord)
        ? `rashi lords ${g.rashiLord} and ${b.rashiLord} are friends (or one graha)`
        : undefined,
  },
  {
    // "aṃśanāthadvandvasyāpi"
    id: 'mc6.33-gana-friendly-navamsa-lords',
    kootas: ['Gana'],
    source: MC_6_33,
    test: ({ g, b }) => {
      if (g.moonNavamsa === undefined || b.moonNavamsa === undefined)
        return { unevaluated: "needs both partners' Moon navamsa sign" };
      const gl = SIGN_LORDS[g.moonNavamsa] ?? 'Sun';
      const bl = SIGN_LORDS[b.moonNavamsa] ?? 'Sun';
      return lordsFriendly(gl, bl)
        ? `Moon-navamsa lords ${gl} and ${bl} are friends (or one graha)`
        : undefined;
    },
  },
  {
    // "kheṭāritvaṃ nāśayet sadbhakūṭam"
    id: 'mc6.33-maitri-good-bhakoot',
    kootas: ['Graha Maitri'],
    source: MC_6_33,
    test: ({ raw }) => (raw.Bhakoot.dosha ? undefined : 'Bhakoot is good'),
  },
  {
    // "rāśyaikye ced bhinnam ṛkṣaṃ dvayoḥ syāt ... nāḍīdoṣo no gaṇānāṃ ca doṣaḥ"
    id: 'mc6.35-same-rashi-different-nakshatra',
    kootas: ['Nadi', 'Gana'],
    source: MC_6_35,
    test: ({ g, b }) =>
      g.rashi === b.rashi && g.nakshatra !== b.nakshatra
        ? 'one Moon sign, different nakshatras'
        : undefined,
  },
  {
    // "nakṣatraikye rāśiyugmaṃ tathaiva"
    id: 'mc6.35-same-nakshatra-different-rashi',
    kootas: ['Nadi', 'Gana'],
    source: MC_6_35,
    test: ({ g, b }) =>
      g.nakshatra === b.nakshatra && g.rashi !== b.rashi
        ? 'one nakshatra, different Moon signs'
        : undefined,
  },
  {
    // "nakṣatraikye pādabhede śubhaṃ syāt"
    id: 'mc6.35-same-nakshatra-different-pada',
    kootas: ['Nadi'],
    source: MC_6_35,
    test: ({ g, b }) =>
      g.nakshatra === b.nakshatra && g.pada !== b.pada
        ? `one nakshatra, different padas (${String(g.pada)} / ${String(b.pada)})`
        : undefined,
  },
];

export interface ExceptionResults {
  readonly found: readonly KootaException[];
  readonly unevaluated: readonly UnevaluatedException[];
}

/**
 * Exceptions for every koota whose raw dosha holds. Only the ids enabled in the profile are
 * evaluated; an exception is never reported for a koota without a dosha.
 */
export function kootaExceptions(
  groom: MatchPartner,
  bride: MatchPartner,
  raw: readonly RawKoota[],
  enabled: readonly string[],
): ExceptionResults {
  const byName = Object.fromEntries(raw.map((k) => [k.koota, k])) as Record<KootaName, RawKoota>;
  const ctx: Ctx = { g: groom, b: bride, raw: byName };
  const found: KootaException[] = [];
  const unevaluated: UnevaluatedException[] = [];
  for (const rule of EXCEPTION_RULES) {
    if (!enabled.includes(rule.id)) continue;
    for (const koota of rule.kootas) {
      if (!byName[koota].dosha) continue;
      const prior = found.filter((f) => f.koota === koota).map((f) => f.id);
      const r = rule.test(ctx, koota, prior);
      if (r === undefined) continue;
      if (typeof r === 'string') {
        found.push({
          id: rule.id,
          koota,
          effect: 'dosha-cancelled',
          condition: r,
          source: rule.source,
          tradition: 'classical',
          reviewStatus: 'draft',
          ...(rule.reading === undefined ? {} : { reading: rule.reading }),
        });
      } else {
        unevaluated.push({
          id: rule.id,
          koota,
          reason: r.unevaluated,
          code: 'FACT_NOT_COMPUTED',
          source: rule.source,
        });
      }
    }
  }
  return { found, unevaluated };
}
