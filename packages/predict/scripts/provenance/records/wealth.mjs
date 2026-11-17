/** The wealth provenance records (see ../records.mjs). decision-tables.md section 12. */
import {
  MALEFIC_BPHS,
  MALEFIC_BESIDE,
  ASPECT,
  MOON_FRAME,
  ASSOC,
  neechaBhangaRecord,
} from './shared.mjs';

const TWO_HOUSES =
  'Wealth reads two houses (section 2.3): the 2nd (BPHS 11.3) is the primary, the 11th (BPHS 11.12) the secondary; the rule feeds the input of its own house.';
const SUBJECT =
  'Subject convention (section 2.2): the first base fact is the finding’s subject, so the counting rule identifies it by (subject, kind).';
const COMBUST_NOTE =
  'Encoded once as the exception rung (section 2): it removes the own-sign or exaltation match of the same graha if that fired, and otherwise still decides the family on the exception rung. Base facts: (the graha, D1) and (Sun, D1), as the section 12.2 table lists them.';

const AFFLICTED_11_16 = {
  en: '— declare surely that the results of that house are lost when [its lord] is afflicted.',
  omitted: true,
};
const BEN_13_2 = { en: 'A benefic in the 2nd gives wealth.', omitted: true };
const MAL_13_2 = { en: 'A malefic [in the 2nd] causes loss of wealth.', omitted: true };
const KENDRA_13_2 = {
  en: 'The 2nd lord in the 2nd, or in a kendra or a trikona, is known to increase wealth.',
  omitted: true,
};
const TRIKA_13_2 = { en: '[The 2nd lord] in a trika causes loss of wealth.', omitted: true };
const JUPITER_70_3A = {
  en: 'By Jupiter [consider] nourishment of the body, learning, children and wealth; …',
  omitted: true,
};
const HOUSE_MAP =
  "The house mapping is editorial (decision-tables.md section 10.2): 48.8 says a graha in a good house gives good results and defines no house; 48.18b-20a supports the - for the 3rd, 6th, 8th and 11th. The + for a kendra or trikona, and reading 32.35-36's 'cruel' 2nd and 12th as a - for a period, are ours.";

/** @typedef {{rule:string,family:string,frames:string[],direction:string,noteEn:string,sources:string[],shown?:Record<string,{en:string,omitted:boolean}>,interpretation:string,exceptions?:string[],disputes?:{id:string,choice:string,why:string}[],tests?:string[]}} Rec */

/** @type {Rec[]} */
export const RECORDS = [
  // ------------------------------------------------------------------ wealth: bhava (2nd and 11th houses)
  {
    rule: 'wealth.bhava.benefic-in-2nd@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your second house counts in favour of wealth, read from the lagna and from the Moon. Whether a planet is a benefic is judged in the birth chart.',
    sources: ['BPHS 13.1-2', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 13.1-2': BEN_13_2 },
    interpretation: `One placement-rung 'supports' match per natural benefic occupying the 2nd house of the frame (13.2b 'dhanadaś ca dhane saumyaḥ': a benefic in the 2nd gives wealth). ${MALEFIC_BPHS} Only the wealth clauses of the 2nd house are used (11.3); its other significations are not. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhava.malefic-in-2nd@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Each natural malefic in your second house counts against wealth, read from the lagna and from the Moon. The verse speaks of ruin of wealth; we read it as financial strain.',
    sources: ['BPHS 13.1-2', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 13.1-2': MAL_13_2 },
    interpretation: `One placement-rung 'afflicts' match per natural malefic occupying the 2nd house of the frame (13.2b 'pāpo dhanavināśakṛt'), softened to financial strain (plan section 2). ${MALEFIC_BPHS} ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT} It is also the source of the period lines' malefic-occupant lean for the 2nd (section 10.2 change 1).`,
  },
  {
    rule: 'wealth.bhava.benefic-aspects-2nd@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your second house counts in favour of wealth. Glances are read in the birth chart.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 11.3', 'BPHS 12.11'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the sign of the 2nd house (11.14 'dṛṣṭo', 11.15 'tadīkṣaṇavaśāt'). ${ASPECT} ${MALEFIC_BPHS} ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhava.benefic-in-11th@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your eleventh house counts in favour of income and gains, read from the lagna and from the Moon.',
    sources: ['BPHS 11.14', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match per natural benefic occupying the 11th house of the frame (11.14 'yo yo śubhair yuto … bhāvo'; the 11th is the house of income, growth and gain, 11.12). ${MALEFIC_BPHS} Supports-only input B11 (section 5, review D6): no located verse says a malefic in the 11th harms gains (21.5 is a moral judgment and is not used), so there is no afflicting counterpart. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhava.benefic-aspects-11th@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your eleventh house counts in favour of income and gains. Glances are read in the birth chart.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the sign of the 11th house (11.14 'dṛṣṭo', 11.15). ${ASPECT} ${MALEFIC_BPHS} Supports-only, as the benefic-in-11th rule. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  // ------------------------------------------------------------------ wealth: bhavesh (2nd lord)
  {
    rule: 'wealth.bhavesh.2nd-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your second house in its own sign or its exaltation sign counts in favour of wealth. A lord in its moolatrikona sign counts as in its own.',
    sources: ['BPHS 13.10', 'BPHS 11.3', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'supports' when the 2nd lord has own sign, moolatrikona or exaltation (13.10 'svabhoccasthe dhanādhīśe': the person supports people, helps others and is famous). Moolatrikona counts as own sign, as in the marriage rule. Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-debilitated-or-enemy@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your second house debilitated or in an enemy’s sign counts against wealth. The verse speaks of a house lord afflicted; we read that as weak in dignity, which is our reading.',
    sources: ['BPHS 11.16', 'BPHS 11.15', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 11.16': AFFLICTED_11_16 },
    interpretation: `Dignity-rung 'afflicts' when the 2nd lord is debilitated or in an enemy's sign (11.15-16: the results of a house are lost when its lord is afflicted, 'pīḍita'; reading 'pīḍita' as lacking dignity is editorial, as for the marriage lord). Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'M6A-W1',
        choice: '11.16 pīḍita read as debilitated or in an enemy sign for the 2nd lord',
        why: 'Editorial (decision-tables.md section 12.2): 11.16 names affliction without defining it; the same proxy is used for the 7th lord in marriage (18.5). The 11th lord has no enemy-sign proxy (owner O3), because 22.11 names only debilitation.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-combust@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your second house too close to the Sun counts against wealth, and outweighs any dignity it has. The verse names a lord afflicted; combustion as one such affliction is our encoding.',
    sources: ['BPHS 11.16', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 11.16': AFFLICTED_11_16 },
    interpretation: `Exception-rung 'afflicts' when the 2nd lord is combust (11.16 'pīḍito vāsya bhāvasya'; combustion as an affliction is the section 2 encoding). ${COMBUST_NOTE} exceptionOf = wealth.bhavesh.2nd-lord-own-or-exalted@1. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'OQ-DT-2',
        choice: 'combustion on the exception rung, overriding own-sign or exalted dignity',
        why: 'The verse names affliction but not how it meets dignity; decision-tables.md section 2 fixes one encoding for every domain.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your second house in the second house, or in a kendra or a trikona, counts in favour of wealth.',
    sources: ['BPHS 13.1-2', 'BPHS 24.14', 'BPHS 24.16', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 13.1-2': KENDRA_13_2 },
    interpretation: `Placement-rung 'supports' when the 2nd lord is in the 2nd, or in a kendra or trikona (1, 4, 5, 7, 9, 10) of the frame (13.1b 'dhanabhāvastho kendrakoṇagato', 24.14a lord of the 2nd in the 2nd: wealthy; 24.16a in the 4th: all wealth). Only the wealth clauses of 24.14 and 24.16 are used. Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-in-11th@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your second house in your eleventh house counts in favour of wealth. The verse adds that both lords should be in kendras or trikonas; we read that as an alternative, not an extra condition.',
    sources: ['BPHS 13.4', 'BPHS 22.9', 'BPHS 24.23', 'BPHS 11.3', 'BPHS 12.11'],
    interpretation: `Placement-rung 'supports' when the 2nd lord is in the 11th of the frame (13.4 'dhaneśe lābhabhāvasthe', 22.9 the exchange of the two lords, 24.23: all gains). 13.4's 'tāv ubhau kendrakoṇasthau' is read as an alternative, not an added condition (editorial, section 12.6). 22.9's 'after marriage' clause is not used. Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'M6A-W2',
        choice: '13.4 read as alternatives',
        why: 'Editorial (decision-tables.md section 12.6): the verse is ambiguous whether both lords must also be in kendras or trikonas; the shorter reading is used and recorded.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-in-trika@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your second house in the sixth, eighth or twelfth house counts against wealth. The verse speaks of loss of wealth; we read it as strain on finances.',
    sources: ['BPHS 13.1-2', 'BPHS 24.24', 'BPHS 11.3', 'BPHS 12.11'],
    shown: { 'BPHS 13.1-2': TRIKA_13_2 },
    interpretation: `Placement-rung 'afflicts' when the 2nd lord is in the 6th, 8th or 12th of the frame (13.2a 'trikastho dhanahānikṛt', 24.24a: without wealth), softened (plan section 2). Unlike the 7th lord (18.2), 13.2a states no exception for own sign or exaltation, so none is made. Only the wealth clause of 24.24 is used. Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-with-benefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your second house sharing its sign with a benefic, or looked on by one, counts in favour of wealth. The verse asks for Jupiter and Venus together; applying it to any benefic is our reading.',
    sources: ['BPHS 13.5', 'BPHS 11.3', 'BPHS 12.11'],
    interpretation: `Association rule on the aspect rung ('supports'): one match per natural benefic in the 2nd lord's D1 sign or casting graha drishti on it (13.5 'yute dṛṣṭe'). The verse needs the 2nd lord in a kendra, the 11th lord in a trikona from it, and both Jupiter and Venus; applying it to the 2nd lord with any benefic is by analogy (editorial, owner O11). ${ASPECT} ${ASSOC} Base facts: [2nd lord, benefic], D1. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'M6A-W3',
        choice: '13.5 applied by analogy to the 2nd lord with any benefic',
        why: 'Editorial, owner O11: the verse names two conditions and two grahas that the rule does not require.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.2nd-lord-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your second house sharing its sign with a malefic, or looked on by one, counts against wealth. The verse names both lords together; applying it to the second lord alone is our reading, and we word it as financial strain.',
    sources: ['BPHS 13.6', 'BPHS 11.3', 'BPHS 12.11'],
    interpretation: `Association rule on the aspect rung ('afflicts'): one match per natural malefic in the 2nd lord's D1 sign or casting graha drishti on it (13.6b 'pāpayuktau vā dṛṣṭau'). 13.6b is dual (the 2nd and 11th lords both with malefics); the single-lord rule is editorial. The result 'nirdhana' is softened to financial strain. ${ASPECT} ${MALEFIC_BPHS} ${MALEFIC_BESIDE} ${ASSOC} Base facts: [2nd lord, malefic], D1. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'M6A-W4',
        choice: '13.6b applied to the 2nd lord alone',
        why: 'Editorial (decision-tables.md section 12.2): the verse is dual.',
      },
    ],
  },
  // ------------------------------------------------------------------ wealth: bhavesh (11th lord)
  {
    rule: 'wealth.bhavesh.11th-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your eleventh house exalted counts in favour of gains. The verse names exaltation; counting its own sign too is our extension, following the second house.',
    sources: ['BPHS 22.2', 'BPHS 13.10', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'supports' when the 11th lord is exalted (22.2b 'ucce'); own sign and moolatrikona are added by analogy with 13.10 (editorial). Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
    disputes: [
      {
        id: 'M6A-W5',
        choice: '22.2 extended from exaltation to own sign',
        why: 'Editorial (decision-tables.md section 12.2): by analogy with 13.10 for the 2nd lord.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.11th-lord-debilitated@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your eleventh house debilitated counts against gains: they come slowly. An enemy’s sign is not counted here, because the verse names only debilitation.',
    sources: ['BPHS 22.11', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when the 11th lord is debilitated (22.11 'nīcabhe'), softened from 'never gain' to gains coming slowly. No enemy-sign proxy (owner O3). Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.11th-lord-combust@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your eleventh house too close to the Sun counts against gains, and outweighs any dignity it has.',
    sources: ['BPHS 22.11', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Exception-rung 'afflicts' when the 11th lord is combust (22.11 'aste'), softened as for debilitation. ${COMBUST_NOTE} exceptionOf = wealth.bhavesh.11th-lord-own-or-exalted@1. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.11th-lord-in-11th-kendra-or-trikona@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your eleventh house in the eleventh house, or in a kendra or a trikona, counts in favour of gains.',
    sources: ['BPHS 22.2', 'BPHS 24.121', 'BPHS 24.131', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Placement-rung 'supports' when the 11th lord is in the 11th, or in a kendra or trikona (1, 4, 5, 7, 9, 10) of the frame (22.2a, 24.121 11th lord in the lagna: wealthy, always gaining; 24.131 in the 11th: gain in all undertakings). Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.11th-lord-in-2nd@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your eleventh house in your second house counts in favour of wealth. The verse adds that both lords should be in kendras or trikonas; we read that as an alternative.',
    sources: ['BPHS 13.4', 'BPHS 22.9', 'BPHS 24.122', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Placement-rung 'supports' when the 11th lord is in the 2nd of the frame (13.4 'lābheśe vā dhanaṃ gate', 22.9, 24.122: all wealth and accomplishments). 13.4 is read as alternatives (editorial, as for the 2nd lord in the 11th). Base fact: (lord, D1). ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  {
    rule: 'wealth.bhavesh.11th-lord-in-trika-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The lord of your eleventh house in the sixth, eighth or twelfth house together with a malefic counts against gains: they come slowly. The lord in such a house without a malefic is not counted, because the verse needs both.',
    sources: ['BPHS 22.11', 'BPHS 11.12', 'BPHS 12.11'],
    interpretation: `Placement-rung 'afflicts': one match per natural malefic sharing the D1 sign of the 11th lord when that lord is in the 6th, 8th or 12th of the frame (22.11 'trike pāpasamanvite'), softened to gains coming slowly. 'Samanvita' is joining, so conjunction only, no aspect. The trika placement is the verse's condition, so the rule stays on the placement rung (decision D3). The 11th lord in a trika without a malefic has no rule (22.11 needs the malefic; 24.126 is not used). ${MALEFIC_BPHS} ${MALEFIC_BESIDE} ${ASSOC} Base facts: [11th lord, malefic], D1. ${TWO_HOUSES} ${MOON_FRAME} ${SUBJECT}`,
  },
  // ------------------------------------------------------------------ wealth: karaka (Jupiter)
  {
    rule: 'wealth.karaka.jupiter-dignified@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Jupiter signifies wealth, and a Jupiter in its own sign, its moolatrikona or its exaltation sign counts in favour. The grading of one half, three-quarters or the full good is Varahamihira’s.',
    sources: ['BPHS 32.34', 'BPHS 70.3', 'BJ 20.11'],
    shown: { 'BPHS 70.3': JUPITER_70_3A },
    interpretation: `Dignity-rung 'supports' when Jupiter, the karaka of the 2nd and 11th houses (32.34) and the significator of wealth (70.3a 'gurunā … arthasampadaḥ'), is exalted, in moolatrikona or in its own sign (BJ 20.11 grades these as complete, three-quarters and half). The kāraka is judged in D1 only and needs no lagna, so it is evaluated with an unknown time too. Base fact: (Jupiter, D1). Per-karaka mode (section 2.4) with one karaka. Same graha as a house lord: counted under the lord (section 2.2). ${SUBJECT}`,
  },
  {
    rule: 'wealth.karaka.jupiter-debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Jupiter debilitated or in an enemy’s sign counts against wealth, as it gives little of its good there (Varahamihira’s grading). Applying that to Jupiter as the wealth significator is our reading.',
    sources: ['BPHS 11.16', 'BJ 20.11', 'BPHS 32.34'],
    shown: { 'BPHS 11.16': AFFLICTED_11_16 },
    interpretation: `Dignity-rung 'afflicts' when Jupiter is debilitated or in an enemy's sign (11.15-16 affliction, read as lacking dignity, editorial; BJ 20.11 'little', 'fruitless'). Base fact: (Jupiter, D1). Needs no lagna. ${SUBJECT}`,
  },
  {
    rule: 'wealth.karaka.jupiter-combust@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Jupiter too close to the Sun counts against wealth and outweighs the sign it holds. Varahamihira treats the good of a combust planet as lost.',
    sources: ['BPHS 32.34', 'BJ 20.11'],
    interpretation: `Exception-rung 'afflicts' when Jupiter is combust (the section 2 encoding; BJ 20.11 'arkagaiḥ … niṣphalam'). ${COMBUST_NOTE} exceptionOf = wealth.karaka.jupiter-dignified@1. Needs no lagna. ${SUBJECT}`,
  },
  // ------------------------------------------------------------------ wealth: timing
  {
    rule: 'wealth.bhava.dasha-of-2nd-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The period of the planet that rules or occupies your second house is when money matters come forward. Whether it reads as supported or as asking patience weighs the planet’s role for your rising sign, the house it sits in and its company; this weighing is ours, drawn from Parashara’s chapter on periods, which gives the method but no verse for the second lord.',
    shown: { 'BPHS 11.16': AFFLICTED_11_16 },
    sources: [
      'BPHS 48.18-20',
      'BPHS 48.8',
      'BPHS 11.16',
      'BPHS 32.35-37',
      'BPHS 34.2',
      'BPHS 34.3-4',
      'BJ 20.11',
    ],
    interpretation: `Timing, not a table input. A Vimshottari mahadasha or antardasha (MD/AD) activates wealth when its lord owns the 2nd from the lagna or occupies it. The 2nd lord's line is editorial: 48.2b, the verse for the 2nd lord's period, is cut for bodily-harm content and is not used; 48.20b ('evaṃ bhāveśasambandhād ūhanīyaṃ daśāphalam') gives the method of inferring a period from the house lords, which is what is applied. Occupant activation is editorial (as marriage timing). Direction: the leans of timing/period-lines.ts, which hold for every domain (owner O4): functional nature (BPHS 34), natal house (kendra or trikona +; 2, 3, 6, 8, 11, 12 -; no own-house exception), company of a 3rd, 6th or 11th lord -, lacking strength -, and a natural malefic other than the nodes in the 2nd - (13.2b, section 10.2 change 1; the wealth bhava input has a malefic-occupant rule). 48.19 'śubhānām api' cancels a functional-benefic lean for a 3rd/6th/8th/11th placement or such company. Any + with any - gives mixed. One line per period lord lists every role (section 10.3). ${HOUSE_MAP} 48.12 (trikona lords in kendras) is not used: section 12.5 does not list it. Periods are windows with a direction, never events.`,
  },
  {
    rule: 'wealth.bhava.dasha-of-11th-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The period of the planet that rules or occupies your eleventh house is when income and gains come forward. Parashara adds that in the eleventh lord’s period gains may meet obstruction, which we carry as a caution on every such period; the wording rests on one reading of the verse and is open to review.',
    shown: { 'BPHS 11.16': AFFLICTED_11_16 },
    sources: [
      'BPHS 48.7',
      'BPHS 48.8',
      'BPHS 11.16',
      'BPHS 48.18-20',
      'BPHS 32.35-37',
      'BPHS 34.2',
      'BPHS 34.3-4',
      'BJ 20.11',
    ],
    interpretation: `Timing, not a table input. A Vimshottari MD/AD activates wealth when its lord owns the 11th from the lagna or occupies it. 48.7a 'lābheśasya daśākāle lābhe bādhā' (obstruction in gain) is carried as a caution on every 11th-lord period, worded as 'gains may meet obstruction' and draft-flagged (owner O5); the rest of the line is cut for bodily-harm content and never used. Direction as wealth.bhava.dasha-of-2nd-lord-or-occupant@1 (leans of timing/period-lines.ts, no own-house exception: a lord in the 11th leans - by 48.18b-19a, which gives the 3rd, 6th and 11th evil results even for benefics). ${HOUSE_MAP} Occupant activation is editorial.`,
    disputes: [
      {
        id: 'M6A-T1',
        choice: '48.7a carried as a caution, not as a direction',
        why: "Draft-flagged (owner O5): 'lābhe bādhā' is read as obstruction in gain; it asks for care without making every 11th-lord period afflicting, which the functional-nature and house leans decide.",
      },
    ],
  },
  {
    rule: 'wealth.karaka.dasha-of-jupiter@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Jupiter signifies wealth, so its periods bring money matters forward. Whether a Jupiter period reads as supported or as asking patience weighs its role for your rising sign, its house and its company.',
    sources: ['BPHS 32.34', 'BPHS 70.3', 'BPHS 48.8', 'BPHS 48.18-20', 'BPHS 34.2', 'BJ 20.11'],
    shown: { 'BPHS 70.3': JUPITER_70_3A },
    interpretation: `Timing, not a table input. A Jupiter MD/AD activates wealth: Jupiter is the karaka of the 2nd and 11th houses (32.34) and signifies wealth (70.3a). Ch. 70 is the ashtakavarga chapter and is cited only for what each graha signifies, as marriage cites 70.3 for Venus. A period of Jupiter that neither owns nor occupies the 2nd or 11th is labelled 'karaka period only'. Direction as wealth.bhava.dasha-of-2nd-lord-or-occupant@1 (leans of timing/period-lines.ts). ${HOUSE_MAP} Only 70.3a, the Jupiter half, is shown; 70.3b is about Venus.`,
  },
  // ------------------------------------------------------------------ wealth: vargottama (section 2.3(b), 3.3)
  {
    rule: 'wealth.bhavesh.2nd-lord-vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the dignity finding on the same planet.",
    sources: ['BJ 1.14'],
    interpretation: `Emitted by the framework (frames/dedupe.ts applyVargottama, section 3.3), not by a rule function: when the 2nd lord has the same sign in D9 and D1, one dignity-rung 'supports' match with base facts {(lord, D1), (lord, D9)} is added to the lagna frame. A graha that is the 2nd lord, the 11th lord and the karaka (example W1) gets this one match, in the highest input where it has a role (section 2.3(b)). No match when the D1 dignity is debilitated or enemy (OQ-DT-6); the graha is still listed. BJ 1.14a calls vargottama navamshas auspicious. The D9 sign is time-sensitive (O8) and is reported as such.`,
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6): BJ 1.14a calls vargottama navamshas auspicious without exception; we give none to a graha that is debilitated or in an enemy sign in D1, because it would contradict the D1 dignity match. The graha is still listed. Open for the human reviewer.',
      },
    ],
  },
  {
    rule: 'wealth.bhavesh.11th-lord-vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart.",
    sources: ['BJ 1.14'],
    interpretation: `As wealth.bhavesh.2nd-lord-vargottama@1, for the 11th lord. If the same graha is also the 2nd lord, the match counts under the 2nd lord only (section 2.3(b)). OQ-DT-6 applies.`,
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6), as for the 2nd lord.',
      },
    ],
  },
  {
    rule: 'wealth.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when Jupiter is debilitated or in an enemy's sign in the birth chart.",
    sources: ['BJ 1.14'],
    interpretation: `As wealth.bhavesh.2nd-lord-vargottama@1, for Jupiter as the karaka. If Jupiter is also the 2nd or 11th lord, the match counts under the lord only (section 2.3(b)). OQ-DT-6 applies.`,
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6), as for the 2nd lord.',
      },
    ],
  },
  neechaBhangaRecord({
    rule: 'wealth.bhavesh.2nd-lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'wealth.bhavesh.2nd-lord-debilitated-or-enemy@1',
    subject: 'the lord of the 2nd',
    who: 'the second lord',
    what: 'wealth',
  }),
  neechaBhangaRecord({
    rule: 'wealth.bhavesh.11th-lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'wealth.bhavesh.11th-lord-debilitated@1',
    subject: 'the lord of the 11th',
    who: 'the eleventh lord',
    what: 'gains',
  }),
  neechaBhangaRecord({
    rule: 'wealth.karaka.jupiter-neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    target: 'wealth.karaka.jupiter-debilitated-or-enemy@1',
    subject: 'Jupiter, the kāraka of wealth',
    who: 'Jupiter',
    what: 'wealth',
  }),
  // ------------------------------------------------------------------ wealth: yoga (U2)
  {
    rule: 'wealth.yoga.dhana-yoga@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says the lords of the fifth and ninth houses give wealth, and so do the planets joined with them. We count it when the lord of the second or eleventh house stands in one sign with the lord of the fifth or ninth, and both are in good standing.',
    sources: ['BPHS 41.16'],
    interpretation: `Placement-rung 'supports' for the catalog yoga 'dhana-yoga' (yogas/catalog.ts, found by rules/yogas.ts yogasOf): the lord of the 2nd or 11th in the same sign as the lord of the 5th or 9th, two different grahas (a graha holding both lordships is not reported). The verse names the 9th and 5th lords and the grahas joined with them; reading the 2nd and 11th lords as the wealth houses (BPHS 11.3, 11.12) is editorial. Gated on strength (frequency gate, handoff yogas-in-readings): both grahas pass strongYogaGraha (not combust, not in the 6th, 8th or 12th, at or above the Shadbala minimum, not debilitated unless classically cancelled), so with the birth time unknown the rule is insufficient. The gate keeps the finding to about 1 chart in 7 (3,000-chart sample, 13.5%). The looser popular variant dhana-yoga-extended is not used (27% even gated). Lagna frame only. Base facts: the two lords (D1).`,
  },
  {
    rule: 'wealth.yoga.raja-exalted-in-2nd@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says that the Moon, Mercury, Jupiter or Venus in its sign of exaltation in the second house, the house of wealth, brings prosperity.',
    sources: ['BPHS 39.18'],
    interpretation: `Placement-rung 'supports' for the catalog yoga 'raja-exalted-in-2nd': the Moon, Mercury, Jupiter or Venus in its exaltation sign and in the 2nd house from the lagna (39.18). Ungated: the condition is rare (about 2.6% of the sample). Lagna frame only, since the 2nd house needs the lagna (insufficient without the birth time). Base facts: the exalted graha (D1).`,
  },
  ...[
    [
      'daridra-lagna-12-exchange',
      '42.2',
      'when the lagna lord stands in the twelfth house and the twelfth lord in the lagna, and the lord of the second or seventh house joins or aspects one of them',
      'the lagna lord in the 12th and the 12th lord in the lagna, either joined or aspected by a different lord of the 2nd or 7th',
    ],
    [
      'daridra-lagna-6-exchange',
      '42.3',
      'when the lagna lord stands in the sixth house and the sixth lord in the lagna, and the lord of the second or seventh house joins or aspects one of them',
      'the lagna lord in the 6th and the 6th lord in the lagna, either joined or aspected by a different lord of the 2nd or 7th',
    ],
    [
      'daridra-ketu-moon-lagna',
      '42.4',
      'when the Moon and Ketu are in the lagna, the lagna lord is in the eighth house, and the lord of the second or seventh house joins or aspects it',
      'the Moon and Ketu in the lagna, the lagna lord in the 8th, joined or aspected by a different lord of the 2nd or 7th',
    ],
    [
      'daridra-lagna-lord-trika',
      '42.5',
      'when the lagna lord is in the sixth, eighth or twelfth house with a malefic and the lord of the second house is in an enemy sign or its fall',
      'the lagna lord in the 6th, 8th or 12th with a malefic, and the 2nd lord in an enemy sign or debilitated',
    ],
    [
      'daridra-lagna-lord-afflicted',
      '42.6',
      'when the lagna lord is joined with a lord of the sixth, eighth or twelfth house, is aspected by a malefic or joined with Saturn, and no benefic aspects it',
      'the lagna lord joined with a different lord of the 6th, 8th or 12th, aspected by a malefic or joined with Saturn, and aspected by no benefic',
    ],
    [
      'daridra-5-9-lords',
      '42.7',
      'when the lord of the fifth house is in the sixth and the lord of the ninth is in the twelfth, each aspected by the lord of the second or seventh house',
      'the 5th lord in the 6th and the 9th lord in the 12th, each aspected by a different lord of the 2nd or 7th',
    ],
    [
      'daridra-reversed',
      '42.12',
      'when every malefic stands in a kendra or trikona and every benefic stands in the sixth, eighth or twelfth house',
      'every malefic among the seven grahas in a kendra or trikona, and every benefic among them in the 6th, 8th or 12th',
    ],
    [
      'daridra-second-mars-saturn',
      '42.16-17',
      'when Mars and Saturn are both in the second house and Mercury does not aspect them',
      'Mars and Saturn both in the 2nd house, with no aspect from Mercury (Mercury\u2019s aspect is the cancellation the verse names)',
    ],
    [
      'daridra-second-sun-saturn',
      '42.17-18',
      'when the Sun in the second house is aspected by Saturn, or Saturn in the second house is aspected by the Sun',
      'the Sun in the 2nd house aspected by Saturn, or Saturn in the 2nd house aspected by the Sun',
    ],
  ].map(([slug, verse, note, cond]) => ({
    rule: `wealth.yoga.${slug}@1`,
    family: 'yoga',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn: `Parashara lists this among the combinations for a hard start with money: ${note}. We count it as a leaning toward money being tight, not as a fixed result.`,
    sources: [`BPHS ${verse}`],
    interpretation: `Placement-rung 'afflicts' for the catalog yoga '${slug}' (yogas/pravrajya-daridra.ts, found by rules/yogas.ts yogasOf): ${cond} (BPHS ${verse}). One rule per verse; the common daridra yogas (daridra-malefic-lagna, daridra-trika-lords) are not used, they fire too often. The maraka lords of the verse (2nd and 7th) are read as the 2nd and 7th lords, the same house reading BPHS 11.3 gives. Not gated further (frequency in the 3,000-chart sample at most 10.0%). Lagna frame only: every condition counts houses from the lagna, so the rule is insufficient without the birth time. The rung is editorial: a classical poverty yoga is read as a 'placement' affliction, with no stronger rung to override a supporting yoga. Base facts: the grahas the yoga names (D1).`,
  })),
];
