/** The children provenance records (M6a, decision-tables.md section 14; see ../records.mjs). */
import { MALEFIC_BPHS, MALEFIC_BESIDE, ASPECT, MOON_FRAME, neechaBhangaRecord } from './shared.mjs';

/**
 * What Why? shows of BPHS 11.6, which education shares: only the clause on children. 'putra' is
 * read as "children" (OQ-DT-17, review V8), so the shown text names no sex; the full translation
 * stays in translationEn.
 */
const SONS_11_6 = {
  'BPHS 11.6': { en: '… children … the wise see from the 5th house.', omitted: true },
};
const SHOWN_32_23 = {
  'BPHS 32.23': { en: '… the child from the 5th from Jupiter …', omitted: true },
};
const D7 =
  'Also read in the D7 frame (BPHS 7.2, rule 6.10; owner O10): the D7 5th is the varga input N, by analogy with the D9 for marriage (editorial).';
const NO_16_3 =
  'No dusthana rule (owner O16: its trigger would be 16.2b) and no combustion rule for the 5th lord (16.3 is must-not-use, OQ-DT-17).';

const VARGOTTAMA_DISPUTE = [
  {
    id: 'OQ-DT-6',
    choice: 'no vargottama match for a debilitated or enemy-sign graha',
    why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
  },
];
const VARGOTTAMA_NOTE =
  "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review.";
const VARGOTTAMA_EDITORIAL =
  "Vargottama is read from the D9 (BJ 1.14a), not the D7; the match is added in the lagna frame only. Editorial choice (OQ-DT-6): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.";

/** @type {import('./personality.mjs').RECORDS} */
export const RECORDS = [
  {
    rule: 'children.bhava.benefic-in-5th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D7'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your fifth house counts in favour for children’s matters, read from the lagna, from the Moon and in the saptamsa.',
    shown: SONS_11_6,
    sources: ['BPHS 11.14', 'BPHS 11.6', 'BPHS 24.53', 'BPHS 7.2'],
    interpretation: `One placement-rung 'supports' match per natural benefic in the 5th house of the frame (11.14; 24.53a joins the 5th lord in the 5th with a benefic). B is supports-only (D6): the malefic-in-the-5th verses (24.53b, 16.17) are not used. ${MALEFIC_BPHS} ${MOON_FRAME} ${D7}`,
  },
  {
    rule: 'children.bhava.benefic-aspects-5th@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your fifth house counts in favour for children’s matters.',
    shown: SONS_11_6,
    sources: ['BPHS 11.14', 'BPHS 16.12', 'BPHS 11.6'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the 5th house of the frame. 16.12 (the 5th aspected by strong Mercury, Jupiter and Venus) is read for 'any benefic aspect' by analogy (editorial, owner O11); no number or sex is ever stated. ${ASPECT} ${MALEFIC_BPHS} ${MOON_FRAME}`,
  },
  {
    rule: 'children.bhavesh.5th-lord-in-5th-kendra-or-trikona@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your fifth house sits in the fifth, or in an angle or a house of fortune. Parashara reads this as happiness from children.',
    shown: {
      // Review V8: the rest of the verse is about a son (a sex), so only the condition is shown.
      'BPHS 24.57': {
        en: 'With the 5th lord in the 9th …',
        omitted: true,
      },
    },
    sources: ['BPHS 16.1', 'BPHS 24.53', 'BPHS 24.55', 'BPHS 24.57'],
    interpretation: `One placement-rung 'supports' match when the 5th lord is in houses 1, 4, 5, 7, 9 or 10 of the frame. 16.1b-2a's 'vā' is read as 'in the 5th, or in a kendra or trikona' (editorial, section 14.6). 16.1b's lagna-lord clause and 16.2b (aputratā) are not encoded. The 5th lord in its own house is a placement of the lord input, so the occupant match of the same graha moves under it (section 2.2 item 5, owner O1). 24.55 and 24.57 (the 7th, 9th) fall inside the set.`,
  },
  {
    rule: 'children.bhavesh.5th-lord-in-2nd@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your fifth house sits in your second house, which the texts connect with a family that grows.',
    sources: ['BPHS 24.50'],
    interpretation: `One placement-rung 'supports' match when the 5th lord is in the 2nd. Editorial: 24.50 gives only a count ('many sons'), and the children reading is an inference from it (review V7, V8); the text never states a number or a sex.`,
  },
  {
    rule: 'children.bhavesh.5th-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon', 'D7'],
    direction: 'supports',
    noteEn:
      'The lord of your fifth house is in its own sign or exalted, which counts in favour for children’s matters.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 7.2'],
    interpretation: `A dignity-rung 'supports' match when the 5th lord is in own sign, moolatrikona or exaltation (11.14-15 by analogy, editorial; 16.16's svocce is not cited without its Jupiter clause). ${D7}`,
  },
  {
    rule: 'children.bhavesh.5th-lord-debilitated@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon', 'D7'],
    direction: 'afflicts',
    noteEn:
      'The lord of your fifth house is debilitated. The texts word this only as children’s matters coming with delay or needing effort.',
    sources: ['BPHS 16.7', 'BPHS 16.8', 'BPHS 7.2'],
    interpretation: `A dignity-rung 'afflicts' match when the 5th lord is debilitated. 16.7 'suteśo nīcago' is one of three joint conditions; this clause is an editorial split, and 'kaṣṭāt' gives the wording (delay or effort). 16.8 is cited by analogy only (its first-half subject is uncertain). The enemy-sign clause is dropped (owner O3). ${NO_16_3} ${D7}`,
  },
  {
    rule: 'children.bhavesh.5th-lord-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A natural malefic shares a sign with the lord of your fifth house, which counts against ease in children’s matters.',
    sources: ['BPHS 11.15'],
    interpretation: `One aspect-rung 'afflicts' association match per malefic in the same D1 sign as the 5th lord (11.15-16 by analogy, editorial). Base facts [lord, malefic]: the lord is the subject (Rule.kind). ${MALEFIC_BPHS} ${MALEFIC_BESIDE} ${MOON_FRAME}`,
  },
  {
    rule: 'children.karaka.jupiter-dignified@1',
    family: 'karaka',
    frames: ['lagna', 'moon', 'D7'],
    direction: 'supports',
    noteEn:
      'Jupiter, the significator of children, is in its own sign or exalted. Varahamihira grades such a planet as giving half or more of its good.',
    sources: ['BPHS 32.34', 'BJ 20.11', 'BPHS 7.2'],
    interpretation: `A dignity-rung 'supports' match when Jupiter is in own sign, moolatrikona or exaltation. Jupiter alone is the kāraka (32.34, 32.23); 32.20 (Saturn) and 32.14 (chara putrakāraka) are recorded in section 14 and not used. ${D7}`,
  },
  {
    rule: 'children.karaka.jupiter-debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna', 'moon', 'D7'],
    direction: 'afflicts',
    noteEn:
      'Jupiter, the significator of children, is debilitated or in an enemy’s sign. Varahamihira grades such a planet as giving little or none of its good.',
    sources: ['BPHS 11.15', 'BJ 20.11'],
    interpretation: `A dignity-rung 'afflicts' match when Jupiter is debilitated or in an enemy's sign (11.15-16, editorial; BJ 20.11 grades). ${D7}`,
  },
  {
    rule: 'children.karaka.jupiter-combust@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Jupiter is too close to the Sun. Varahamihira treats the good of a combust planet as lost.',
    sources: ['BJ 20.11'],
    interpretation: `The section 2 combustion encoding: one exception-rung 'afflicts' match, exceptionOf children.karaka.jupiter-dignified@1. Base facts [Jupiter, Sun]. It does not rest on 16.3 (must-not-use).`,
  },
  {
    rule: 'children.karaka.benefic-in-5th-from-jupiter@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'A benefic sits in the fifth sign from Jupiter. Parashara also reads children from the fifth from Jupiter.',
    sources: ['BPHS 32.23', 'BPHS 11.14'],
    shown: SHOWN_32_23,
    interpretation: `One placement-rung 'supports' match per natural benefic in the 5th sign from Jupiter (32.23 with 11.14). Base facts are the occupants only, not Jupiter (owner O9). Lagna frame only. ${MALEFIC_BPHS}`,
  },
  {
    rule: 'children.karaka.malefic-in-5th-from-jupiter@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      'A malefic sits in the fifth sign from Jupiter. Parashara also reads children from the fifth from Jupiter.',
    sources: ['BPHS 32.23', 'BPHS 11.15'],
    shown: SHOWN_32_23,
    interpretation: `One placement-rung 'afflicts' match per natural malefic in the 5th sign from Jupiter (32.23 with 11.15). Occupants only (owner O9). Lagna frame only. ${MALEFIC_BPHS}`,
  },
  {
    rule: 'children.strength.5th-lord-strong@1',
    family: 'strength',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Parashara’s verse ties a strong lord of the fifth house to a count of children. This report takes from it only that a strong fifth lord supports children’s matters, which is our inference, and never a count.',
    sources: ['BPHS 16.12'],
    interpretation: `Strength family (owner O3): dignity-rung 'supports' when the lord of the 5th meets its Shadbala minimum (M5, variant raman-bphs@1, ADR 0013). Base fact: (5th lord, D1). With the birth time unknown it is insufficient (FACT_NOT_COMPUTED). No row reads the strength family (as career, OQ-DT-5), so the match is shown but does not change the verdict. Editorial: 16.12 gives only a count ('bahavaḥ putrāḥ'), and the children reading of a strong 5th lord is an inference from it (review V7, V8, as 24.50); the text never states a number or a sex.`,
  },
  // ------------------------------------------------------------------ children: vargottama (section 3.3)
  {
    rule: 'children.bhavesh.vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: VARGOTTAMA_NOTE,
    sources: ['BJ 1.14'],
    interpretation: `Emitted by the framework (frames/dedupe.ts applyVargottama, decision-tables.md section 3.3 item 2), not by a rule function: when the 5th lord (lagna frame) has the same sign in D9 and D1, one dignity-rung 'supports' match with base facts {(lord, D1), (lord, D9)} is added to the lagna frame. BJ 1.14a calls vargottama navamshas auspicious. No match when the D1 dignity is debilitated or enemy (OQ-DT-6); the graha is still listed. ${VARGOTTAMA_EDITORIAL}`,
    disputes: VARGOTTAMA_DISPUTE,
  },
  {
    rule: 'children.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: `${VARGOTTAMA_NOTE} When Jupiter, the significator of children, also rules your fifth house, it is counted once, as the fifth lord.`,
    sources: ['BJ 1.14', 'BPHS 32.34'],
    interpretation: `As children.bhavesh.vargottama@1, for Jupiter, the only kāraka (32.34). If Jupiter is also the 5th lord (Leo and Scorpio lagnas), the match counts under bhavesh only and Jupiter is listed there (section 2.3(b): once per graha, in its highest input). ${VARGOTTAMA_EDITORIAL}`,
    disputes: VARGOTTAMA_DISPUTE,
  },
  {
    rule: 'children.bhava.dasha-of-5th-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The period of the planet that rules or occupies your fifth house is when children’s matters come to the fore. Whether it reads as supported or as asking more patience depends on that planet’s place in your chart.',
    shown: {
      'BPHS 48.4': {
        en: 'In the ripening [period] of the 5th lord … happiness from children.',
        omitted: true,
      },
    },
    sources: ['BPHS 48.4', 'BPHS 48.8', 'BPHS 48.18-20', 'BJ 20.11'],
    interpretation: `Timing, not a table input. A Vimshottari MD or AD activates children when its lord owns the 5th from the lagna (48.4a 'putrajaṃ sukham') or occupies it (editorial, section 10.2). Direction: the leans of timing/period-lines.ts (section 10.2, owner O4: functional nature, natal house, company of a 3rd/6th/11th lord, lack of strength, 48.19 'śubhānām api'); children adds none and carries no caution. Wording (D5): children's matters come to the fore; never an event, an age or a date. Needs the lagna.`,
  },
  {
    rule: 'children.karaka.dasha-of-jupiter@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'A Jupiter period is when children’s matters come to the fore, since Jupiter is their significator.',
    sources: ['BPHS 32.34', 'BPHS 70.3', 'BPHS 48.18-20', 'BJ 20.11'],
    shown: {
      'BPHS 70.3': {
        en: 'By Jupiter: … learning, children, wealth and prosperity.',
        omitted: true,
      },
    },
    interpretation: `Timing, not a table input. A Jupiter MD or AD activates children (32.34; 70.3a 'putra'). Direction from the same leans as children.bhava.dasha-of-5th-lord-or-occupant@1. A Jupiter period that neither owns nor occupies the 5th is labelled 'kāraka period only'.`,
  },
  neechaBhangaRecord({
    rule: 'children.bhavesh.5th-lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'children.bhavesh.5th-lord-debilitated@1',
    subject: 'the lord of the 5th',
    who: 'the fifth lord',
    what: 'children',
  }),
  neechaBhangaRecord({
    rule: 'children.karaka.jupiter-neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    target: 'children.karaka.jupiter-debilitated-or-enemy@1',
    subject: 'Jupiter, the kāraka of children',
    who: 'Jupiter',
    what: 'children',
  }),
];
