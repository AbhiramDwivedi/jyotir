/**
 * The health provenance records (decision-tables.md section 13). Health reads the same house as
 * personality, so nine of its rules are twins of personality rules (same clause, rung and
 * direction, own id and domain; rule ids are unique and a rule serves one domain). The twins are
 * derived from the personality records below; the rest are written here. Health is tendencies
 * only: no record shows the 8th house, death, longevity or the timing of an illness.
 */
import { RECORDS as PERSONALITY } from './personality.mjs';
import { MALEFIC_BPHS, ASPECT, MOON_FRAME } from './shared.mjs';

/** BPHS 12.1, the clause each twin uses, worded without the house numbers (decision D4). */
const AFFLICT_12_1 = {
  en: 'The lord of the body (the lagna lord) with a malefic, or gone to one of the difficult places, takes away bodily happiness.',
  omitted: true,
};

const asHealth = (id) => id.replace(/^personality\./, 'health.');
const TWINS = [
  'personality.bhava.benefic-in-1st@1',
  'personality.bhava.benefic-aspects-1st@1',
  'personality.bhavesh.lord-own-or-exalted@1',
  'personality.bhavesh.lord-debilitated-or-enemy@1',
  'personality.bhavesh.lord-combust@1',
  'personality.bhavesh.lord-in-kendra-or-trikona@1',
  'personality.bhavesh.lord-in-dusthana@1',
  'personality.bhavesh.lord-with-malefic@1',
  'personality.bhavesh.vargottama@1',
];
/** Records the twin must word differently: no house number in any reader text. */
const TWIN_OVERRIDES = {
  'personality.bhavesh.lord-in-dusthana@1': {
    noteEn:
      'The verse can be read two ways: the lagna lord with a malefic, or in one of the difficult houses, as two separate conditions, or as one joint condition. We read them as separate. Unlike the lagna lord with a malefic, a lord placed in a difficult house is not softened by a benefic that joins it.',
    shown: { 'BPHS 12.1': AFFLICT_12_1 },
  },
  'personality.bhavesh.lord-with-malefic@1': { shown: { 'BPHS 12.1': AFFLICT_12_1 } },
};

const twin = (r) => {
  const own = TWIN_OVERRIDES[r.rule] ?? {};
  const out = {
    ...r,
    ...own,
    rule: asHealth(r.rule),
    exceptions: (r.exceptions ?? []).map(asHealth),
    interpretation: `Health twin of ${r.rule} (decision-tables.md section 13.2 reuses personality's inputs; rule ids are unique, so health has its own id). Same clause, rung, direction and base facts. ${r.interpretation}`,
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

/** BPHS 48.18-20 as a health period line may show it: no house number beyond the 3rd, 6th and 11th. */
const PERIOD_18_20 = {
  en: 'Of grahas gone to the 3rd, 6th or 11th, or joined with the lords of the 3rd, 6th and 11th, even of benefics, the period gives evil results; and of those in a place the text counts as unwanted, likewise. Thus the results of a period are to be inferred from the relations of the house lords.',
  omitted: true,
};

/** @type {import('./personality.mjs').RECORDS} */
export const RECORDS = [
  ...TWIN_RECORDS,
  // ------------------------------------------------------------------ bhava (B)
  {
    rule: 'health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A malefic that joins or looks at your first house counts against bodily ease, but only when no benefic also looks at it, as the verse itself says. The verse names both the lagna and the Moon, so both are read.',
    sources: ['BPHS 12.3', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic that occupies or casts graha drishti on the 1st house of the frame (12.3 'krūragrahair dṛṣṭe'thavā yute'), only when no benefic aspects it (12.3 'śubhadṛṣṭivihīne'). The verse's condition is the missing benefic aspect, so the rule sits on the aspect rung (decision-tables.md section 13.2). A benefic that only joins the 1st is not an aspect and does not cancel (the verse says dṛṣṭi). 12.3 names 'the lagna or the Moon', so both frames are classical here; in the Moon frame the Moon is the anchor, never its own joiner. This replaces personality.bhava.malefic-in-1st@1 (12.4a, looks) and personality.bhava.malefic-aspects-1st-without-benefic@1 for health; where both would fire on one malefic the family state is the same (section 2 decides by the deciding rung). ${ASPECT} ${MALEFIC_BPHS} ${MOON_FRAME}`,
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
      'Varahamihira grades a planet that is debilitated as giving none of its good and one in an enemy’s sign as giving little. For the Sun, the planet of bodily vigour, we read that as a tendency to need more care.',
    sources: ['BJ 20.11', 'BPHS 32.34', 'BPHS 70.1', 'BPHS 11.15'],
    interpretation: `Dignity-rung 'afflicts' when the Sun is debilitated or in an enemy's sign (BJ 20.11 'little', 'fruitless'; 11.15-16 by analogy, editorial, decision-tables.md section 13.2). Mirror of health.karaka.sun-dignified@1. Base fact (Sun, D1).`,
  },
  // ------------------------------------------------------------------ yoga (Y, lagna frame only)
  {
    rule: 'health.yoga.benefics-in-kendra-trikona@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says benefics in the angles and the houses of fortune remove illness. We ask for all of Jupiter, Venus and Mercury, Mercury only when it counts as a benefic, to be so placed, and read it as a tendency to bodily ease.',
    sources: ['BPHS 12.2', 'BPHS 3.11'],
    shown: {
      'BPHS 12.2': {
        en: 'Benefics placed in kendras and trikonas are held to remove all illness.',
        omitted: true,
      },
    },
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
    interpretation: `Placement-rung 'afflicts', a combination: one match when all three hold in the lagna frame: a natural malefic occupies the 6th house, the 6th lord shares a D1 sign with a malefic, and Saturn shares a D1 sign with Rahu (17.13b-14a 'rogasthānagate pāpe tadīśe pāpasaṃyute rāhuṇā saṃyute mande'). A partial match does not count (editorial, decision-tables.md section 13.6). Base facts: the malefics in the 6th, the 6th lord, Saturn and Rahu (Ketu is a malefic, BPHS 3.11). The 6th house enters health only through this yoga (OQ-DT-15). The verse's 'sarvadā' (always) is not used; the result is rendered only as a tendency. ${MALEFIC_BPHS}`,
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
      'BPHS 48.8',
      'BPHS 48.12',
      'BPHS 48.18-20',
      'BPHS 12.3',
      'BPHS 34.2',
      'BJ 20.11',
    ],
    shown: { 'BPHS 48.18-20': PERIOD_18_20 },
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
];
