/** The education provenance records (see ../records.mjs). Table: decision-tables.md section 15. */
import { MALEFIC_BPHS, MALEFIC_BESIDE, ASPECT, MOON_FRAME, neechaBhangaRecord } from './shared.mjs';

const LAGNA_MOON = ['lagna', 'moon'];
const FIFTH_OWN = 'education.bhavesh.5th-lord-own-or-exalted@1';
const K_DIGN = 'education.karaka.dignified@1';
const EDITORIAL_5TH =
  'The verse tying learning to the 5th is BPHS 11.6; a rule on the 5th lord or the 5th house leans on it and on the general house rule 11.14-16 (editorial where no learning verse is located).';
const SUPPORTS_ONLY =
  'The 5th-house input is supports-only (review-M6a D6): no located verse makes an afflicted 5th harm learning, so no rule of the input afflicts.';
const L4_NOTE =
  'The 4th lord is a supports-only input: no located verse says an afflicted 4th lord harms learning.';
const KARAKA_BASIS =
  'Kārakas for learning: Jupiter (BPHS 3.13 jñānasukhada, 3.27 sarvaśāstraviśārada) and Mercury (PD 15.15 vidyā; no BPHS verse naming Mercury for learning was located, owner decision). Each is judged on its own and the verdicts combine by decision-tables.md section 2.4.';
const NO_MAX =
  'Unlike a single-kāraka domain, a match here concerns one kāraka: the first base fact is the kāraka.';
const COMBUST =
  'Combustion is encoded once (decision-tables.md section 2): an exception-rung afflicts match that removes the dignified rule’s supports match for the same graha.';
const VARGOTTAMA_NOTE =
  "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review.";
const VARGOTTAMA_INTERP = (who, slot) =>
  `Emitted by the framework (frames/dedupe.ts applyVargottama, decision-tables.md section 3.3), not by a rule function: when ${who} has the same sign in D9 and D1, one dignity-rung 'supports' match with base facts {(graha, D1), (graha, D9)} is added to the lagna frame in the ${slot} input, once per graha (section 2.3(b)), and the graha's D9 dignity match is dropped. BJ 1.14a calls vargottama navamshas auspicious. No match when the D1 dignity is debilitated or enemy (OQ-DT-6); the graha is still listed. Education reads no varga input, so only the vargottama finding uses the navamsa.`;
const OQ6 = {
  id: 'OQ-DT-6',
  choice: 'no vargottama match for a debilitated or enemy-sign graha',
  why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6): BJ 1.14a calls vargottama navamshas auspicious without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
};
/** The direction of every education period line (decision-tables.md sections 10.2, 10.3). */
const TIMING_DIRECTION =
  "Direction, from the leans every domain shares (section 10.2): functional nature (34.2, 34.3-4); natal house, a kendra or trikona + and the 2nd, 3rd, 6th, 8th, 11th and 12th -; the company of a 3rd, 6th or 11th lord - (48.18b-20, 'śubhānām api'); lacking strength (debilitated, in an enemy's sign or combust) -, graded in the reader text by BJ 20.11 as in career and children. The house mapping is editorial: 48.8 says a graha in a good house gives good results but defines no good or bad house; 48.18b-20a supports the - for the 3rd, 6th and 11th. 48.12 is not cited (section 15.5 does not list it; it speaks only of trikona lords in kendras and kendra lords in konas). No malefic-occupant lean and no caution house for education (section 10.2). One line per lord lists every role (section 10.3). Periods are windows with a direction, never events or dates.";

/** What Why? shows of the verses this domain shares with children: only the clauses on learning. */
const LEARNING_11_6 = {
  'BPHS 11.6': {
    en: 'Yantra and mantra, learning, the working of the intellect, sons … and the like: the wise see from the 5th house.',
    omitted: true,
  },
};
const AUTHOR_24_57 = {
  en: 'With the 5th lord in the 9th … he himself is an author, famous, …',
  omitted: true,
};
const LEARNING_24_113 = {
  en: 'The lord of the 10th in the 5th: endowed with all learning, …',
  omitted: true,
};

/** @typedef {{rule:string,family:string,frames:string[],direction:string,noteEn:string,sources:string[],shown?:Record<string,{en:string,omitted:boolean}>,interpretation:string,exceptions?:string[],disputes?:{id:string,choice:string,why:string}[],tests?:string[]}} Rec */

/** @type {Rec[]} */
export const RECORDS = [
  // ------------------------------------------------------------------ bhava (5th house, supports-only)
  {
    rule: 'education.bhava.benefic-in-5th@1',
    family: 'bhava',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'Each natural benefic in your fifth house, the house of learning, counts in favour, read from the lagna and from the Moon. Whether a planet is a benefic is judged in the birth chart.',
    shown: LEARNING_11_6,
    sources: ['BPHS 11.14', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match per natural benefic occupying the 5th house of the frame (11.14 'śubhair yuto … bhāvo'), the 5th being the house of learning (11.6). ${MALEFIC_BPHS} A twin of children.bhava.benefic-in-5th@1 under education's own id, a deviation from decision-tables.md section 15.2, which names the children rule for reuse: the domain evaluator reads only the rules of the domain being judged, so the children rule would never fire for education, and reusing its id would also reuse the children reader text (coordinator decision). Same logic and verse. The malefic-in-the-5th verses are excluded (section 14.2). ${SUPPORTS_ONLY} Base fact: (occupant, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'education.bhava.benefic-aspects-5th@1',
    family: 'bhava',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your fifth house, the house of learning, counts in favour, read from the lagna and from the Moon.',
    shown: LEARNING_11_6,
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the sign of the 5th house (11.14 'dṛṣṭo'; 11.15 'tadīkṣaṇavaśāt'). ${ASPECT} ${MALEFIC_BPHS} A twin of children.bhava.benefic-aspects-5th@1 under education's own id, a deviation from decision-tables.md section 15.2, which names the children rule for reuse: the domain evaluator reads only the rules of the domain being judged, so the children rule would never fire for education, and reusing its id would also reuse the children reader text (coordinator decision). Same logic and verse. ${SUPPORTS_ONLY} Base fact: (aspecting graha, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'education.bhava.10th-lord-in-5th@1',
    family: 'bhava',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'Parashara says the lord of the tenth house placed in the fifth gives a person all learning. We count it in favour, read from the lagna and from the Moon. Read from the e-text only; printed edition not checked.',
    shown: { ...LEARNING_11_6, 'BPHS 24.113': LEARNING_24_113 },
    sources: ['BPHS 24.113', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match when the 10th lord of the frame occupies the 5th (24.113 'karmeśe sutabhāvasthe sarvavidyāsamanvitaḥ'; the other clauses of the verse, joy, wealth and sons, are not used). Base fact: (10th lord, D1), the occupant being the subject (section 2.2 item 1). The rule is a bhava input because the 5th is the house read; it shares the base fact (10th lord, D1) with career's lord rules only across domains. ${SUPPORTS_ONLY} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ bhavesh (5th lord)
  {
    rule: 'education.bhavesh.5th-lord-in-1st-4th-9th-11th@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'Parashara gives learning to the fifth lord placed in the first, fourth, ninth or eleventh house. We count that placement in favour, from the lagna and from the Moon.',
    shown: { ...LEARNING_11_6, 'BPHS 24.57': AUTHOR_24_57 },
    sources: ['BPHS 24.49', 'BPHS 24.52', 'BPHS 24.57', 'BPHS 24.59', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match when the 5th lord is in the 1st (24.49a, learned), 4th (24.52, good intellect), 9th (24.57, an author) or 11th (24.59, learned, an author). The other clauses of these verses (24.49b, sons, wealth) are not used. The 5th lord in the 5th is its own rule (11.14). Base fact: (5th lord, D1). ${EDITORIAL_5TH} ${MOON_FRAME}`,
  },
  {
    rule: 'education.bhavesh.5th-lord-in-5th@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'A house joined by its own lord prospers, and the fifth is the house of learning, so the fifth lord in the fifth counts in favour. This rests on the general rule for houses, not on a verse about learning.',
    shown: LEARNING_11_6,
    sources: ['BPHS 11.14', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match when the 5th lord occupies the 5th (11.14 'bhāvo vā patidṛṣṭayuk', the house joined by its lord). No learning-specific verse was located (editorial; OQ-DT-18). A lord in its own house is one placement, and the same graha's benefic-occupant match moves under the lord (section 2.2 item 5, owner O1). Base fact: (5th lord, D1). ${MOON_FRAME}`,
    disputes: [
      {
        id: 'OQ-DT-18',
        choice: 'the 5th lord in the 5th counts in favour on 11.14 alone',
        why: 'Editorial (decision-tables.md section 15.6): 11.14 states the general house rule; no verse on learning says the 5th lord in the 5th gives it. Open for the human reviewer.',
      },
    ],
  },
  {
    rule: 'education.bhavesh.5th-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'supports',
    exceptions: ['education.bhavesh.5th-lord-combust@1'],
    noteEn:
      'A house whose lord is in its own sign or exalted is well served, and the fifth is the house of learning. We count the fifth lord in its own sign, moolatrikona or exaltation in favour.',
    shown: LEARNING_11_6,
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BJ 20.11', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'supports' when the 5th lord of the frame is exalted, in moolatrikona or in its own sign (BJ 20.11 grades these as the complete, three-quarters and half good; 11.14-15 is the general house rule; editorial for learning). ${EDITORIAL_5TH} Moolatrikona counts as own sign. Strength (bala) is not computed before M5; 'strong' is satisfied only by own sign, moolatrikona or exaltation (OQ-DT-5). Base fact: (5th lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'education.bhavesh.5th-lord-debilitated-or-enemy@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'afflicts',
    noteEn:
      'A house whose lord is debilitated or in an enemy sign is not well served. We read that of the fifth lord as a weight against learning coming easily.',
    shown: {
      ...LEARNING_11_6,
      'BPHS 11.16': {
        en: '… or afflicted: declare surely that the results of that house are lost.',
        omitted: true,
      },
    },
    sources: ['BPHS 11.15', 'BPHS 11.16', 'BJ 20.11', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when the 5th lord of the frame is debilitated or in an enemy's sign (11.15-16 'pīḍito vā … phalaṃ naṣṭam', read as the house lord afflicted; BJ 20.11 'alpa', 'niṣphala'). Editorial for learning (section 15.2). Base fact: (5th lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'education.bhavesh.5th-lord-combust@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'afflicts',
    noteEn:
      'A planet very close to the Sun gives little of its own, so a fifth lord that close counts against learning. We let the closeness decide, so such a lord is not also counted as well placed.',
    shown: LEARNING_11_6,
    sources: ['BJ 20.11', 'BPHS 11.6', 'BPHS 12.11'],
    interpretation: `Fires when the 5th lord is combust. Decision-tables.md section 15.2 cites the section 2 encoding, which career and children ground in BJ 20.11 'arkagaiḥ … niṣphalam' (a planet with the Sun gives nothing); the reading for learning is editorial. ${COMBUST} Exception-rung 'afflicts' with exceptionOf = ${FIFTH_OWN}. Base facts: (5th lord, D1) then (Sun, D1); the lord is the subject. ${MOON_FRAME}`,
    disputes: [
      {
        id: 'OQ-DT-2',
        choice: 'combustion on the exception rung, overriding own-sign or exalted dignity',
        why: 'BJ 20.11 names closeness to the Sun as a weakness but says nothing on how it meets own sign; decision-tables.md section 2 fixes one encoding',
      },
    ],
  },
  // ------------------------------------------------------------------ bhavesh (4th lord)
  {
    rule: 'education.bhavesh.4th-lord-in-1st-4th-7th@1',
    family: 'bhavesh',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'Parashara says the lord of the fourth house in the first is adorned with learning, in the fourth is knowledgeable, and in the seventh has much learning. We count those placements in favour, as a support to the fifth house.',
    sources: ['BPHS 24.37', 'BPHS 24.40', 'BPHS 24.43', 'BPHS 11.5', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match when the 4th lord is in the 1st (24.37), 4th (24.40) or 7th (24.43); only the learning clauses are used (24.43's 'gives up the father's wealth' and 'mute-like' are not). The 4th reaches learning only through these three verses: the 4th-house signification verse 11.5 lists no learning. ${L4_NOTE} The rule feeds the second-house input (bhavesh@4, section 2.3). Base fact: (4th lord, D1). ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ karaka (Jupiter, Mercury)
  {
    rule: 'education.karaka.dignified@1',
    family: 'karaka',
    frames: LAGNA_MOON,
    direction: 'supports',
    exceptions: ['education.karaka.combust@1'],
    noteEn:
      'Parashara makes Jupiter the giver of knowledge and Phaladeepika makes Mercury the giver of learning. We count each in favour when it stands in its own sign, moolatrikona or exaltation.',
    sources: ['BPHS 3.13', 'BPHS 3.27', 'PD 15.15', 'BJ 20.11'],
    interpretation: `One dignity-rung 'supports' match per kāraka (Jupiter, Mercury) in own sign, moolatrikona or exaltation. The kāraka basis is the one decision-tables.md section 15.2 cites: 3.13 Jupiter jñānasukhada, 3.27 sarvaśāstraviśārada, PD 15.15 Mercury vidyā. BJ 20.11 supplies only the grades the reader text gives (exaltation full, moolatrikona three-quarters, own sign half). ${KARAKA_BASIS} ${NO_MAX} Base fact: (kāraka, D1). A kāraka needs no lagna, so the rule is read with an unknown birth time too. A kāraka that is also the 5th or 4th lord is counted under the lord when the subject and kind coincide (section 2.2 item 4; example C1 of 2.4). Strength (bala) is not computed before M5 (OQ-DT-5).`,
  },
  {
    rule: 'education.karaka.debilitated-or-enemy@1',
    family: 'karaka',
    frames: LAGNA_MOON,
    direction: 'afflicts',
    noteEn:
      'Varahamihira says a planet in an enemy sign gives little and a debilitated one gives nothing. We count Jupiter or Mercury so placed as a weight against learning coming easily.',
    shown: {
      'BPHS 11.16': {
        en: '… or afflicted: declare surely that the results of that house are lost.',
        omitted: true,
      },
    },
    sources: ['BPHS 11.15', 'BPHS 11.16', 'BJ 20.11', 'BPHS 3.13', 'PD 15.15'],
    interpretation: `One dignity-rung 'afflicts' match per kāraka (Jupiter, Mercury) debilitated or in an enemy's sign (11.15-16 'pīḍito', the cite of decision-tables.md section 15.2, read for a kāraka by analogy, editorial; BJ 20.11 'little', 'fruitless' supplies the grades the reader text gives). ${KARAKA_BASIS} Base fact: (kāraka, D1). Needs no lagna.`,
  },
  {
    rule: 'education.karaka.combust@1',
    family: 'karaka',
    frames: LAGNA_MOON,
    direction: 'afflicts',
    noteEn:
      'Varahamihira says a planet too close to the Sun gives nothing. We count a combust Jupiter or Mercury against learning, and let the closeness decide over its own sign or exaltation.',
    sources: ['BJ 20.11', 'BPHS 3.13', 'PD 15.15'],
    interpretation: `One exception-rung 'afflicts' match per combust kāraka, with exceptionOf = ${K_DIGN}. ${COMBUST} Decision-tables.md section 15.2 cites the section 2 encoding, grounded as in career and children in BJ 20.11 'arkagaiḥ … niṣphalam'. Mercury is within its combustion range in a large share of charts, so its slot is often challenging (OQ-DT-11 asks whether to narrow the orb). Base facts: (kāraka, D1) then (Sun, D1). Needs no lagna. ${KARAKA_BASIS}`,
    disputes: [
      {
        id: 'OQ-DT-11',
        choice: "Mercury's combustion uses the standard orb",
        why: 'Decision-tables.md section 17 keeps the orb open: Mercury is combust in a large share of charts, so its slot is often challenging. Open for the human reviewer.',
      },
    ],
  },
  {
    rule: 'education.karaka.with-benefic@1',
    family: 'karaka',
    frames: LAGNA_MOON,
    direction: 'supports',
    noteEn:
      'A house or planet joined by benefics prospers, so we count Jupiter or Mercury in the same sign as a natural benefic in favour. This is our reading of the general rule for houses, not a verse about learning.',
    sources: ['BPHS 11.14', 'BPHS 3.13', 'PD 15.15'],
    interpretation: `One aspect-rung 'supports' association match per kāraka (Jupiter, Mercury) and per natural benefic in the same sign (11.14 by analogy, editorial). 'With' means the same D1 sign. ${MALEFIC_BPHS} The rule sits below placement and dignity (decided D3, as marriage). A kāraka with both a benefic and a malefic is 'mixed' with a RULE_CONFLICT warning (section 2.1). Base facts: (kāraka, D1) then (associate, D1); the kāraka is the subject (section 2.2 item 1). When both kārakas share a sign each is joined by the other: one match per kāraka slot. ${KARAKA_BASIS}`,
  },
  {
    rule: 'education.karaka.with-malefic@1',
    family: 'karaka',
    frames: LAGNA_MOON,
    direction: 'afflicts',
    noteEn:
      'A planet joined by malefics is weighed down, so we count Jupiter or Mercury in the same sign as a natural malefic against learning. For Mercury, Varahamihira adds that it takes the nature of its company.',
    sources: ['BPHS 11.15', 'BJ 2.5', 'BPHS 3.13', 'PD 15.15'],
    interpretation: `One aspect-rung 'afflicts' association match per kāraka and per natural malefic in the same sign (11.15 by analogy, editorial; BJ 2.5b for Mercury taking the nature of its company). 'With' means the same D1 sign. ${MALEFIC_BPHS} ${MALEFIC_BESIDE} Below placement and dignity (D3). Base facts: (kāraka, D1) then (associate, D1). ${KARAKA_BASIS}`,
  },
  // ------------------------------------------------------------------ vargottama (section 3.3)
  {
    rule: 'education.bhavesh.5th-lord-vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: VARGOTTAMA_NOTE,
    sources: ['BJ 1.14'],
    interpretation: VARGOTTAMA_INTERP('the 5th lord (lagna frame)', 'L5'),
    disputes: [OQ6],
  },
  {
    rule: 'education.bhavesh.4th-lord-vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: VARGOTTAMA_NOTE,
    sources: ['BJ 1.14'],
    interpretation: VARGOTTAMA_INTERP('the 4th lord (lagna frame)', 'L4'),
    disputes: [OQ6],
  },
  {
    rule: 'education.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: VARGOTTAMA_NOTE,
    sources: ['BJ 1.14'],
    interpretation: `${VARGOTTAMA_INTERP('Jupiter or Mercury (the kārakas)', 'K')} A kāraka that is also the 5th or 4th lord has the finding under the lord's input only (section 2.3(b): once per graha, in the highest input where it has a role).`,
    disputes: [OQ6],
  },
  // ------------------------------------------------------------------ timing (section 15.5)
  {
    rule: 'education.bhava.dasha-of-5th-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says the period of the fifth lord brings the gaining of learning. We apply it to the lord of the fifth house and to any planet sitting in it; the period of the fourth lord is not used, as the verse for it speaks of house and land.',
    sources: ['BPHS 48.4', 'BPHS 48.8', 'BPHS 48.18-20', 'BPHS 34.2', 'BPHS 34.3-4', 'BJ 20.11'],
    interpretation: `Timing, not a table input. A Vimshottari mahadasha or antardasha (MD/AD) activates education when its lord owns the 5th from the lagna (48.4a 'pañcameśasya pāke ca vidyāptiḥ') or occupies it (editorial, decision-tables.md section 10.2). The 4th lord does not activate (section 15.5): 48.3b gives its period house and land, not learning. ${TIMING_DIRECTION}`,
  },
  {
    rule: 'education.karaka.dasha-of-karaka@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Jupiter and Mercury are the planets of learning, so their periods bring education matters forward. A period of one of them that neither rules nor sits in the fifth house is marked as a significator period only.',
    sources: [
      'BPHS 70.3a',
      'BPHS 3.13',
      'PD 15.15',
      'BPHS 48.8',
      'BPHS 48.18-20',
      'BPHS 34.2',
      'BJ 20.11',
    ],
    interpretation: `Timing, not a table input. A Jupiter or Mercury MD or AD activates education: Jupiter as the giver of knowledge (70.3a 'guruṇā … vidyā', only the first half of the verse; 3.13), Mercury on PD 15.15 (vidyā; owner decision), the cites of decision-tables.md section 15.5. A lord that activates only as a kāraka is labelled 'kāraka period only' (section 10.2). ${TIMING_DIRECTION}`,
  },
  neechaBhangaRecord({
    rule: 'education.bhavesh.5th-lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'education.bhavesh.5th-lord-debilitated-or-enemy@1',
    subject: 'the lord of the 5th',
    who: 'the fifth lord',
    what: 'learning',
  }),
  neechaBhangaRecord({
    rule: 'education.karaka.neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    target: 'education.karaka.debilitated-or-enemy@1',
    subject: 'an education kāraka (Jupiter or Mercury)',
    who: 'a planet that signifies learning',
    what: 'learning',
  }),
];
