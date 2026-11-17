/**
 * The health provenance records (decision-tables.md section 13). Health reads the same house as
 * personality, so nine of its rules are twins of personality rules (same clause, rung and
 * direction, own id and domain; rule ids are unique and a rule serves one domain). The twins are
 * derived from the personality records below; the rest are written here. Health is tendencies
 * only: no record shows the 8th house, death, longevity or the timing of an illness.
 */
import { RECORDS as PERSONALITY } from './personality.mjs';
import { MALEFIC_BPHS, MALEFIC_BESIDE, ASPECT, MOON_FRAME, neechaBhangaRecord } from './shared.mjs';

/** BPHS 12.1, the clause each twin uses, worded without the house numbers (decision D4). */
const AFFLICT_12_1 = {
  en: 'The lord of the body (the lagna lord) with a malefic, or gone to one of the difficult places, takes away bodily happiness.',
  omitted: true,
};

/** BPHS 12.1 for the period line: the lagna lord is the lord of the body (section 10.2). */
const BODY_12_1 = { en: 'The lord of the body (the lagna lord) …', omitted: true };
/** BPHS 12.2a without its result: health text never names an illness (scope, section 13). */
const WEAK_12_2A = {
  en: 'The lagna lord combust, in debilitation, or in an enemy’s sign …',
  omitted: true,
};
/** BPHS 12.2b without its result. */
const YOGA_12_2B = { en: 'Benefics placed in kendras and trikonas are held to …', omitted: true };
/** BPHS 12.4b, the health clause only (section 13.2); 12.4a is about looks. */
const EASE_12_4B = {
  en: '… With the lagna joined or aspected by gentle grahas, one is endowed with bodily happiness.',
  omitted: true,
};
/** BPHS 11.15b and 11.16 for the Sun as kāraka (section 13.2: 11.15-16, editorial), no house number. */
const AFFLICT_11_15 = {
  en: '… Whatever house lord is ruined [naṣṭa], or joined with the lords of the trika houses and the like —',
  omitted: true,
};
const AFFLICT_11_16 = {
  en: '— declare surely that the results of that house are lost when [its lord] is afflicted.',
  omitted: true,
};

/**
 * The health twin's key of a personality rule key. A twin keeps its own version: the personality
 * rule's version moves when its matches change, the health twin's only when its own do.
 */
const HEALTH_VERSION = { 'personality.bhavesh.lord-with-malefic@2': 1 };
const asHealth = (key) => {
  const id = key.replace(/^personality\./, 'health.');
  const v = HEALTH_VERSION[key];
  return v === undefined ? id : id.replace(/@\d+$/, `@${v}`);
};
const TWINS = [
  'personality.bhava.benefic-in-1st@1',
  'personality.bhava.benefic-aspects-1st@1',
  'personality.bhava.malefic-aspects-1st-without-benefic@1',
  'personality.bhavesh.lord-own-or-exalted@1',
  'personality.bhavesh.lord-debilitated-or-enemy@1',
  'personality.bhavesh.lord-combust@1',
  'personality.bhavesh.lord-in-kendra-or-trikona@1',
  'personality.bhavesh.lord-in-dusthana@1',
  'personality.bhavesh.lord-with-malefic@2',
  'personality.bhavesh.vargottama@1',
];
/**
 * Records the twin must word or cite differently: no house number, illness or looks in any
 * reader text, and section 13.2's cite where it differs from section 7.2's. `extra` is
 * appended to the interpretation.
 */
const TWIN_OVERRIDES = {
  'personality.bhava.benefic-in-1st@1': { shown: { 'BPHS 12.4': EASE_12_4B } },
  'personality.bhava.benefic-aspects-1st@1': {
    sources: ['BPHS 11.14', 'BPHS 12.4', 'BPHS 12.11'],
    shown: { 'BPHS 12.4': EASE_12_4B },
    extra:
      "Section 13.2 cites 11.14 ('yo yo śubhair yuto dṛṣṭo bhāvaḥ': a house joined or aspected by benefics prospers) for this rule, so the health twin leads with 11.14; 12.4b ('saumyakhetair … dṛṣṭe lagne … dehasukhānvitaḥ') is the health clause and stays as the second source.",
  },
  'personality.bhava.malefic-aspects-1st-without-benefic@1': {
    noteEn:
      "A malefic's glance on your first house counts against bodily ease only when no benefic also looks at it, as the verse itself says. The verse names both the lagna and the Moon, so both are read.",
    extra:
      "Kept beside health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2 (section 13 item 1), which states only a malefic joining the 1st; this rule states the aspecting one, so each malefic gives one line. Cite: 12.3 ('krūragrahair dṛṣṭe … śubhadṛṣṭivihīne'), as section 7.2. Section 13.2 lists 11.15 for this rule, but 11.15 ('tadīkṣaṇavaśāt … yad yad bhāvapatir naṣṭaḥ') has no clause on a malefic's aspect, so 11.15 is not used here.",
  },
  'personality.bhavesh.lord-debilitated-or-enemy@1': {
    noteEn:
      'Parashara counts a lagna lord so placed against the body. We read it only as a tendency to need more care, never as a diagnosis.',
    shown: { 'BPHS 12.2': WEAK_12_2A },
  },
  'personality.bhavesh.lord-combust@1': { shown: { 'BPHS 12.2': WEAK_12_2A } },
  'personality.bhavesh.lord-in-dusthana@1': {
    noteEn:
      'The verse can be read two ways: the lagna lord with a malefic, or in one of the difficult houses, as two separate conditions, or as one joint condition. We read them as separate. Unlike the lagna lord with a malefic, a lord placed in a difficult house is not softened by a benefic that joins it.',
    shown: { 'BPHS 12.1': AFFLICT_12_1 },
  },
  'personality.bhavesh.lord-with-malefic@2': { shown: { 'BPHS 12.1': AFFLICT_12_1 } },
};

const twin = (r) => {
  const { extra, ...own } = TWIN_OVERRIDES[r.rule] ?? {};
  const out = {
    ...r,
    ...own,
    rule: asHealth(r.rule),
    exceptions: (r.exceptions ?? []).map(asHealth),
    interpretation: `Health twin of ${r.rule} (decision-tables.md section 13.2 reuses personality's inputs; rule ids are unique, so health has its own id). Same clause, rung, direction and base facts. ${r.interpretation}${extra ? ` ${extra}` : ''}`,
  };
  if (r.rule === 'personality.bhavesh.lord-combust@1')
    out.disputes = [{ ...r.disputes[0], choice: r.disputes[0].choice }];
  return out;
};

/** @type {import('./personality.mjs').RECORDS} */
const TWIN_RECORDS = TWINS.map((id) => {
  const r = PERSONALITY.find((x) => x.rule === id);
  if (!r) throw new Error(`no personality record ${id}`);
  return twin(r);
});

/**
 * BPHS 48.18-20 as a health period line may show it: no house number beyond the 3rd, 6th and
 * 11th, and 'pāpaphala' rendered literally as 'malefic results', not 'evil'.
 */
const PERIOD_18_20 = {
  en: 'Of grahas gone to the 3rd, 6th or 11th, or joined with the lords of the 3rd, 6th and 11th, even of benefics, the period gives malefic results [pāpaphala]; and of those in a place the text counts as unwanted, likewise. Thus the results of a period are to be inferred from the relations of the house lords.',
  omitted: true,
};

/** @type {import('./personality.mjs').RECORDS} */
export const RECORDS = [
  ...TWIN_RECORDS,
  // ------------------------------------------------------------------ bhava (B)
  {
    rule: 'health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A malefic that joins your first house counts against bodily ease, but only when no benefic looks at it, as the verse itself says. A malefic that only looks at the first house is the verse’s other case and is given as its own finding. The verse names both the lagna and the Moon, so both are read.',
    sources: ['BPHS 12.3', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic that occupies the 1st house of the frame (12.3 'krūragrahair … yute'), only when no benefic aspects it (12.3 'śubhadṛṣṭivihīne'). The verse's condition is the missing benefic aspect, so the rule sits on the aspect rung (decision-tables.md section 13.2). A benefic that only joins the 1st is not an aspect and does not cancel (the verse says dṛṣṭi). 12.3 names 'the lagna or the Moon', so both frames are classical here; in the Moon frame the Moon is the anchor, never its own joiner. This replaces personality.bhava.malefic-in-1st@1 (12.4a, looks) for health. Version 2: @1 also matched a malefic casting graha drishti on the 1st (12.3 'dṛṣṭe'), the very match of health.bhava.malefic-aspects-1st-without-benefic@1, the twin of personality's 12.3 aspect rule (section 13.2), which fires on the same condition (a malefic aspects the 1st, no benefic aspects it). One malefic so gave two reader lines for one finding. @2 leaves the aspect clause to the twin; the two matches were on one rung with one direction, so every family state is the same as under @1 (section 2 decides by the deciding rung). ${ASPECT} ${MALEFIC_BPHS} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ bhavesh (L)
  {
    rule: 'health.bhavesh.lagna-lord-movable-benefic-aspect@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'A lagna lord that stands in a movable sign and is looked at by a benefic counts in favour of bodily ease. The verse also lists fame and prosperity; only the bodily ease is used here.',
    sources: ['BPHS 12.6', 'BPHS 12.11'],
    shown: {},
    interpretation: `Aspect-rung 'supports': the 1st lord of the frame is in a movable sign (Aries, Cancer, Libra, Capricorn) and at least one natural benefic casts graha drishti on it (12.6 'lagneśe cararāśisthe śubhagrahanirīkṣite … dehasaukhyasamanvitaḥ'). Only the last clause (bodily ease) is used. One match per aspecting benefic, base facts (lord, D1) then (benefic, D1); the subject is the lord. 'Aspected by benefics' is read as at least one benefic aspect (editorial, decision-tables.md section 13.2). In the Moon frame the Moon is the anchor and is not an aspector. ${ASPECT} ${MALEFIC_BPHS} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ karaka (K: the Sun)
  {
    rule: 'health.karaka.sun-dignified@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The Sun is the planet of the self and of bodily vigour. Varahamihira grades a planet that is exalted, in its moolatrikona or in its own sign as giving most of its good, so a Sun so placed counts in favour.',
    sources: ['BPHS 32.34', 'BPHS 70.1', 'BJ 20.11'],
    interpretation: `Dignity-rung 'supports' when the Sun is exalted, in moolatrikona or in its own sign (BJ 20.11: complete, three-quarters, half). Karaka of the 1st by BPHS 32.34; 70.1 gives the Sun's result as self, nature and strength ('shakti'), read here as bodily vigour (editorial; no located verse makes the Sun the karaka of health as such, decision-tables.md section 13.1, OQ-DT-15). There is no combust rule for the Sun (section 13.2). Evaluated in both frames (the Sun's sign does not change with the frame; section 2.2 counts it once when the Sun is also the lord). Base fact (Sun, D1).`,
  },
  {
    rule: 'health.karaka.sun-debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Parashara says a house’s results are lost when its lord is weakened or afflicted, and Varahamihira grades a debilitated planet as giving none of its good and one in an enemy’s sign as giving little. Applying this to the Sun, the planet of bodily vigour, is our reading, and we take it only as a tendency to need more care.',
    sources: ['BPHS 11.15', 'BPHS 11.16', 'BJ 20.11', 'BPHS 32.34', 'BPHS 70.1'],
    shown: { 'BPHS 11.15': AFFLICT_11_15, 'BPHS 11.16': AFFLICT_11_16 },
    interpretation: `Dignity-rung 'afflicts' when the Sun is debilitated or in an enemy's sign (decision-tables.md section 13.2 cites 11.15-16, editorial: 11.15b 'yad yad bhāvapatir naṣṭaḥ' and 11.16 'pīḍitaḥ … tadbhāvaphalaṃ naśyet', a weakened or afflicted lord, read as lacking dignity and applied to the kāraka by analogy; BJ 20.11 'little', 'fruitless' grades the two signs). Mirror of health.karaka.sun-dignified@1. Base fact (Sun, D1).`,
  },
  // ------------------------------------------------------------------ yoga (Y, lagna frame only)
  {
    rule: 'health.yoga.benefics-in-kendra-trikona@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara speaks well of benefics in the angles and the houses of fortune. We ask for all of Jupiter, Venus and Mercury, Mercury only when it counts as a benefic, to be so placed, and read it as a tendency to bodily ease.',
    sources: ['BPHS 12.2', 'BPHS 3.11'],
    shown: { 'BPHS 12.2': YOGA_12_2B },
    disputes: [
      {
        id: 'OQ-DT-15',
        choice: 'the strict reading: every one of Jupiter, Venus and Mercury (when benefic)',
        why: "12.2b says 'benefics' without naming them; the strict 'all' reading rarely fires. The Moon is left out because its nature varies with the phase and the verse does not name it. Open for the human reviewer.",
      },
    ],
    interpretation: `Placement-rung 'supports', a combination (decision-tables.md section 2.2 item 1): one match when every one of Jupiter, Venus and Mercury is in a kendra or trikona (houses 1, 4, 5, 7, 9, 10) of the lagna, Mercury counted only when benefic (not in the sign of a malefic, BPHS 3.11); a malefic Mercury is ignored. The Moon is excluded (editorial). Lagna frame only (the Moon frame is OQ-DT-15). Base facts: the counted grahas in D1. A combination is never moved by the counting rule. ${MALEFIC_BPHS}`,
  },
  {
    rule: 'health.yoga.malefic-6th-lord-saturn-rahu@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      'A malefic in the sixth house, the sixth lord joined with a malefic, and Saturn joined with Rahu together point to a tendency to need care of the body. All three parts must be present; the verse’s "always" is not used.',
    sources: ['BPHS 17.13-14', 'BPHS 3.11'],
    interpretation: `Placement-rung 'afflicts', a combination: one match when all three hold in the lagna frame: a natural malefic occupies the 6th house, the 6th lord shares a D1 sign with a malefic, and Saturn shares a D1 sign with Rahu (17.13b-14a 'rogasthānagate pāpe tadīśe pāpasaṃyute rāhuṇā saṃyute mande'). A partial match does not count (editorial, decision-tables.md section 13.6). Base facts: the malefics in the 6th, the 6th lord, Saturn and Rahu (Ketu is a malefic, BPHS 3.11). The 6th house enters health only through this yoga (OQ-DT-15). The verse's 'sarvadā' (always) is not used; the result is rendered only as a tendency. ${MALEFIC_BPHS} ${MALEFIC_BESIDE}`,
  },
  // ------------------------------------------------------------------ timing
  {
    rule: 'health.bhava.dasha-of-lagna-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The period of the planet that rules or occupies your lagna is read as a time to look after bodily ease. Whether it reads as supported or as asking more care weighs the planet’s role for your rising sign, the house it sits in and the planets it sits with; this weighing is ours, drawn from Parashara’s chapters on periods.',
    sources: [
      'BPHS 48.2',
      'BPHS 12.1',
      'BPHS 48.8',
      'BPHS 48.18-20',
      'BPHS 12.3',
      'BPHS 34.2',
      'BJ 20.11',
    ],
    shown: { 'BPHS 12.1': BODY_12_1, 'BPHS 48.18-20': PERIOD_18_20 },
    interpretation: `Timing, not a table input. A Vimshottari MD or AD activates health when its lord owns or occupies the lagna (48.2a 'lagneśasya daśākāle satkīrtir dehajaṃ sukham': good fame and happiness; 'dehaja' is 'of the body' or 'of a son', uncertain, so the health sense is editorial, by 48.20b's method and 11.2/12.1: the lagna is the body). Occupant activation is editorial. Direction: the leans of timing/period-lines.ts (decision-tables.md section 10.2, owner O4: functional nature; natal house, with the reason code 'dusthana' for the 6th, 8th and 12th so the wording never names the house, decision D4; company of a 3rd/6th/11th lord; lacking strength; 48.19 'shubhanam api'), plus health's own lean: a natural malefic other than the nodes in the 1st leans - (12.3). No own-house exception. No caution. The 6th lord's period (48.4b, cut) is not activated (OQ-DT-15). The window is a period with a direction, never an event; wording is 'a period to look after bodily ease'. Needs the lagna, so with an unknown time no window is given.`,
  },
  {
    rule: 'health.karaka.dasha-of-sun@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The Sun signifies the self and bodily vigour, so its periods are read as times to look after bodily ease. Which way a Sun period leans weighs the Sun’s role for your rising sign, the house it sits in and the planets it sits with.',
    sources: [
      'BPHS 32.34',
      'BPHS 70.1',
      'BPHS 48.8',
      'BPHS 48.18-20',
      'BPHS 12.3',
      'BPHS 34.2',
      'BJ 20.11',
    ],
    shown: { 'BPHS 48.18-20': PERIOD_18_20 },
    interpretation: `Timing, not a table input. A Sun MD or AD activates health: the Sun is the karaka of the 1st (32.34) and 70.1 gives it self, nature and strength ('shakti', read as bodily vigour, editorial, OQ-DT-15). A period whose lord activates only as the Sun is labelled 'karaka period only' (decision-tables.md section 10.2). Direction: the same leans as health.bhava.dasha-of-lagna-lord-or-occupant@1, with no karaka-specific change. Needs the lagna for the functional nature and houses, so with an unknown time no window is given.`,
  },
  neechaBhangaRecord({
    rule: 'health.bhavesh.lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'health.bhavesh.lord-debilitated-or-enemy@1',
    subject: 'the lord of the 1st',
    who: 'the lagna lord',
    what: 'health',
  }),
  neechaBhangaRecord({
    rule: 'health.karaka.sun-neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    target: 'health.karaka.sun-debilitated-or-enemy@1',
    subject: 'the Sun, the kāraka of the 1st',
    who: 'the Sun',
    what: 'health',
  }),
];
