/** The career provenance records (see ../records.mjs). Table: docs/spec/decision-tables.md section 11. */
import { MALEFIC_BPHS, MALEFIC_BESIDE, MOON_FRAME, ASSOC, neechaBhangaRecord } from './shared.mjs';

const D10_FRAME =
  'The D10 frame is an interpretation of BPHS 7.3 (daśāṃśe mahat phalam, "in the daśāṃśa, the great result"; BPHS 6.13 gives how the D10 signs are counted): the text does not say career, and no D10 judging rules are located (OQ-DT-16). The same house, lord and occupants are read in the D10 chart.';
const SHADBALA =
  'Strength (bala) is Shadbala (M5, variant raman-bphs@1, ADR 0013): a graha is strong at or above its required minimum in rupas and lacks strength below it. Shadbala needs the birth time, so with the time unknown the rule is insufficient (FACT_NOT_COMPUTED). No table row reads the strength family (OQ-DT-5), so the match is shown but does not change the verdict.';
const KARAKAS =
  'The career kārakas are the Sun, Mercury, Jupiter and Saturn (Phaladeepika 15.17, draft; BPHS 32.34 names Mercury alone for the 10th and 70.2b gives Mercury trade, work and livelihood). Each is judged on its own and the four are combined by decision-tables.md section 2.4. Taking Phaladeepika’s four is an owner decision (decision-tables.md section 11.6); BPHS stays primary for the house and lord rules. The Phaladeepika e-text is unproofed and its licence does not allow redistribution, so the reading stays at review status draft until checked against a printed public-domain edition (OQ-DT-16).';
const DIGNITY_BJ =
  'BJ 20.11 grades a graha in exaltation, moolatrikona or own sign as complete, three-quarters and half good; a friend’s sign (a quarter) does not fire.';
const VARGOTTAMA_DISPUTE = [
  {
    id: 'OQ-DT-6',
    choice: 'no vargottama match for a debilitated or enemy-sign graha',
    why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
  },
];
const GOOD_HOUSE_VERSES = [
  'BPHS 24.109',
  'BPHS 24.110',
  'BPHS 24.111',
  'BPHS 24.112',
  'BPHS 24.113',
  'BPHS 24.115',
  'BPHS 24.117',
  'BPHS 24.118',
  'BPHS 24.119',
];

/** @typedef {{rule:string,family:string,frames:string[],direction:string,noteEn:string,sources:string[],shown?:Record<string,{en:string,omitted:boolean}>,interpretation:string,exceptions?:string[],disputes?:{id:string,choice:string,why:string}[],tests?:string[]}} Rec */

/** @type {Rec[]} */
export const RECORDS = [
  // ------------------------------------------------------------------ career: bhava (house 10)
  {
    rule: 'career.bhava.benefic-in-10th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your tenth house, the house of work and standing, counts in favour. It is read from the lagna, from the Moon and in the tenth-part chart. Whether a planet is a benefic is always judged in the birth chart.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 11.11', 'BPHS 6.13', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match per natural benefic occupying the 10th house of the frame (11.14 'yo yo śubhair yuto … bhāvo'; 11.15 declares the house's well-being). BPHS 11.11 gives the 10th rulership, livelihood (ākāśa-vṛtti, uncertain) and honour; its father, living abroad and debt are not used. ${MALEFIC_BPHS} The nature is always judged in D1, also in the D10 frame. Base fact: (occupant, varga of the frame). Supports-only: malefics in the 10th count only inside career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th@1 (21.18). ${MOON_FRAME} ${D10_FRAME}`,
  },
  {
    rule: 'career.bhava.benefic-aspects-10th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your tenth house counts in favour, read from the lagna, from the Moon and in the tenth-part chart.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 11.11', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'supports' match per natural benefic that aspects the 10th house of the frame (11.14 'dṛṣṭo'; 11.15 'tadīkṣaṇavaśāt'). ${MALEFIC_BPHS} Aspect = graha drishti of the engine (BPHS 26, whole-sign). Read in the lagna, Moon and D10 frames; in the D10 the aspect is counted between D10 signs. ${MOON_FRAME} ${D10_FRAME} Base fact: (aspecting benefic, D1).`,
  },
  // ------------------------------------------------------------------ career: bhavesh (10th lord)
  {
    rule: 'career.bhavesh.10th-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'supports',
    noteEn:
      'Parashara reads the lord of your tenth house in its own sign or exalted as good for your standing and work. This is read from the lagna, from the Moon and in the tenth-part chart.',
    sources: ['BPHS 21.2', 'BPHS 21.14', 'BPHS 6.13', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'supports' when the lord of the 10th has own sign, moolatrikona or exaltation by sign in the frame's chart (21.2 'svocce svāṃśe svarāśige'; 21.14 'svoccasamāśrite'). Moolatrikona counts as own sign. The clause 'sabale' (strong) is not computed before M5 (see career.strength.10th-lord-strong@1); dignity stands in for it as the one computable form (editorial, decision-tables.md section 11.2). 21.2's 'svāṃśe' (own amsha) is not read. Base fact: (10th lord, varga of the frame). Combustion of the lord overrides this match (career.bhavesh.10th-lord-combust@1). ${MOON_FRAME} ${D10_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-debilitated@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'afflicts',
    noteEn:
      'Parashara says that when the lord of the tenth house lacks strength, your work may meet obstacles. We read a debilitated tenth lord as the clearest case of that. This is read from the lagna, the Moon and the tenth-part chart.',
    sources: ['BPHS 21.3', 'BPHS 21.22', 'BPHS 6.13', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when the lord of the 10th is debilitated in the frame's chart. Clause used: 21.3a 'karmādhipo balonaś cet karmavaikalyam ādiśet' (if the 10th lord lacks strength, declare deficiency in work); the second half of 21.3 (Rahu in a kendra or trikona) is not used. Debilitation is read as the one computable form of 'balona' before M5 (editorial, decision-tables.md section 11.2); no enemy-sign proxy (owner O3). Base fact: (10th lord, varga of the frame). ${MOON_FRAME} ${D10_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-combust@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A tenth lord close enough to the Sun to be combust is read as losing strength, which Parashara links with obstacles in work. Combustion outweighs the lord’s own-sign or exalted dignity.',
    sources: ['BPHS 21.3', 'BPHS 12.11'],
    exceptions: ['career.bhavesh.10th-lord-own-or-exalted@1'],
    interpretation: `Exception-rung 'afflicts' when the lord of the 10th is combust (the engine's combustion orbs, D1). It overrides career.bhavesh.10th-lord-own-or-exalted@1 for the same graha (the section 2 encoding). Combustion is read as loss of strength under 21.3a 'balona' (editorial, decision-tables.md section 11.2). Read in the lagna and Moon frames only; combustion is a D1 fact. Base facts: (10th lord, D1), (Sun, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-in-good-house@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Parashara describes the lord of the tenth house in the 1st, 2nd, 3rd, 4th, 5th, 7th, 9th, 10th or 11th house as giving good results, for work and standing in some of these houses and in general in the others. This is read from the lagna and from the Moon. Read from the e-text only; printed edition not checked.',
    sources: [...GOOD_HOUSE_VERSES, 'BPHS 21.14', 'BPHS 12.11'],
    interpretation: `Placement-rung 'supports' when the lord of the 10th stands in house 1, 2, 3, 4, 5, 7, 9, 10 or 11 of the frame (24.109-113, 115, 117-119; 21.14 for the kendra or trikona). Checked in the pinned e-text (lines 1638-1663): only 24.109 (khyāta, famous), 24.110 (rājamānya, honoured by the king), 24.117 (rājā … tatsamaḥ, a king or his equal) and 24.118 (sarvakarmapaṭu, skilled in all work) carry a work or status clause; 24.111 (3rd: brothers, servants, valour), 24.112 (4th: mother, vehicles, land, house), 24.113 (5th: learning, joy, wealth, sons), 24.115 (7th: wife, high-minded, truthful) and 24.119 (11th: wealth, sons, happiness) do not, and are read as general good results, not as career content. Section 11.1 names only 24.111, 24.114 and 24.119 as clause-free; the e-text adds 24.112, 24.113 and 24.115 (reported as a spec defect). Not used: '24.109 sickly in childhood'. Base fact: (10th lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-in-dusthana@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Parashara gives the lord of the tenth house in the 6th, 8th or 12th house poor results; we read them as difficulty in work, to be met with patience. This is read from the lagna and from the Moon. Read from the e-text only; printed edition not checked.',
    sources: ['BPHS 24.114', 'BPHS 24.116', 'BPHS 24.120', 'BPHS 21.4', 'BPHS 12.11'],
    interpretation: `Placement-rung 'afflicts' when the lord of the 10th stands in house 6, 8 or 12 of the frame (24.114 the 6th, 24.116 the 8th, 24.120 the 12th; 21.4 'anyathā', otherwise). Tendencies only, and our reading: 24.114 (6th: no happiness from the father, without wealth, harassed by enemies) carries no work clause and is read as poor results in general; 24.116 (8th) 'karmahīna', without work, is softened to difficulty in work; 24.120 (12th) 'rājagṛhe vyayaḥ', spending at the royal house, is read as costs that come with working life. Checked in the pinned e-text (lines 1649-1663). Not used: '24.116 long-lived'. Base fact: (10th lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-with-benefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Parashara says the lord of the tenth house sharing a sign with a benefic brings gain in work and in dealings with authority. This is read from the lagna and from the Moon.',
    sources: ['BPHS 21.4', 'BPHS 11.14', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'supports' per natural benefic in the same sign as the 10th lord (21.4 'karmeśe śubhasaṃyukte': saṃyukta means in the same sign; aspects are not association). ${MALEFIC_BPHS} ${ASSOC} ${MOON_FRAME}`,
  },
  {
    rule: 'career.bhavesh.10th-lord-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'We read the lord of the tenth house sharing a sign with a malefic as the other side of Parashara’s rule that benefic company brings gain; work may need more effort. This is read from the lagna and from the Moon.',
    sources: ['BPHS 21.4', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'afflicts' per natural malefic in the same sign as the 10th lord, read from 21.4's 'anyathā' ('otherwise, otherwise') after the benefic clause (editorial reading of the converse). ${MALEFIC_BPHS} ${MALEFIC_BESIDE} ${ASSOC} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ career: yoga
  {
    rule: 'career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th@1',
    family: 'yoga',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Parashara names one combination for deficiency in work: the tenth lord debilitated, a malefic in the tenth house, and a malefic in the seventh house (the tenth from the tenth). All three must hold. It points to a difficult stretch in work, not a fixed outcome.',
    sources: ['BPHS 21.18', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when all three clauses of 21.18 hold in the frame: the 10th lord debilitated, a natural malefic in the 10th, and a natural malefic in the 10th from the 10th (the 7th) (owner O12: one conjunctive verse). The rung is editorial: the verse includes a debilitation, so it ranks above the two relation yogas if both fire (decision-tables.md section 11.2). ${MALEFIC_BPHS} Base facts: the 10th lord and the malefics in the 10th and the 7th. ${MOON_FRAME}`,
  },
  {
    rule: 'career.yoga.10th-and-lagna-lords-exchange@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'When the lord of your tenth house stands in the lagna and the lagna lord stands in the tenth house, Parashara reads their periods as bringing gain of position. This is counted only when they are two different planets.',
    sources: ['BPHS 48.17', 'BPHS 21.22'],
    interpretation: `Placement-rung 'supports' when the 10th lord is in the lagna sign and the lagna lord in the 10th (48.17b-18a, both conditions joint; 21.22 'lagnakarmeśasambandhād', from the relation of the lagna and 10th lords). The verse is about their periods (rājya-lābha, "gain of rulership" read as gain of position); we use the natal relation as a supporting finding (editorial). Not fired when one graha holds both lordships (Virgo: Mercury; Pisces: Jupiter). Lagna frame only. Base facts: the two lords and their houses.`,
  },
  {
    rule: 'career.yoga.10th-lord-with-lagna-lord-in-lagna@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'When the lord of your tenth house stands in the lagna with the lagna lord, and the Moon is in a kendra or trikona, Parashara says you are devoted to good work. All three conditions must hold.',
    sources: ['BPHS 21.15', 'BPHS 21.22'],
    interpretation: `Placement-rung 'supports' when the 10th lord is in the lagna, joined with the lagna lord, and the Moon is in a kendra or trikona from the lagna (21.15; three joint conditions; 21.22 for the relation of the two lords). Not fired when one graha holds both lordships. Lagna frame only. Base facts: the two lords, the Moon.`,
  },
  // ------------------------------------------------------------------ career: karaka (per kāraka)
  {
    rule: 'career.karaka.dignified@1',
    family: 'karaka',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'supports',
    noteEn:
      'Each of the planets that signify work (the Sun, Mercury, Jupiter and Saturn) counts in favour when it stands in its own sign, in its moolatrikona sign or exalted. Varahamihira grades such a planet as giving complete, three-quarters or half of its good.',
    sources: [
      'BJ 20.11',
      'PD 15.17',
      'BPHS 32.34',
      'BPHS 70.2',
      'BPHS 6.13',
      'BPHS 7.3',
      'BPHS 12.11',
    ],
    interpretation: `Dignity-rung 'supports' per career kāraka (one match per graha) that is exalted, in moolatrikona or in its own sign in the frame's chart. ${DIGNITY_BJ} ${KARAKAS} The first source is the BJ grading the rule applies; the list of kārakas rests on the other sources. Base fact: (kāraka, varga of the frame). Combustion of the kāraka overrides this match (career.karaka.combust@1). ${MOON_FRAME} ${D10_FRAME}`,
  },
  {
    rule: 'career.karaka.debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna', 'moon', 'D10'],
    direction: 'afflicts',
    noteEn:
      'Each of the planets that signify work counts against when it stands in debilitation or in an enemy’s sign. Parashara says a house’s results suffer when its planets are afflicted, and Varahamihira grades such a planet as giving little.',
    sources: ['BPHS 11.16', 'BPHS 11.15', 'BJ 20.11', 'PD 15.17', 'BPHS 12.11'],
    shown: {
      'BPHS 11.16': {
        en: 'A house is afflicted when its planets are afflicted, and its results suffer.',
        omitted: true,
      },
    },
    interpretation: `Dignity-rung 'afflicts' per career kāraka that is debilitated or in an enemy's sign in the frame's chart. BPHS 11.16 'pīḍito vā … phalaṃ naṣṭam' (afflicted: the results are lost) is read as pīḍita (editorial, decision-tables.md section 11.2); BJ 20.11 grades a graha in an enemy's or debilitated sign as little or fruitless. ${KARAKAS} Base fact: (kāraka, varga of the frame). ${MOON_FRAME} ${D10_FRAME}`,
  },
  {
    rule: 'career.karaka.combust@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A planet that signifies work counts against when it is combust, too close to the Sun to show its strength. This is not applied to the Sun itself, and it outweighs the planet’s own-sign or exalted dignity.',
    sources: ['BJ 20.11', 'PD 15.17', 'BPHS 12.11'],
    exceptions: ['career.karaka.dignified@1'],
    interpretation: `Exception-rung 'afflicts' per career kāraka other than the Sun that is combust (D1). It overrides career.karaka.dignified@1 for the same graha (the section 2 encoding). Combustion is read as loss of the strength BJ 20.11 grades (editorial); whether Mercury, never far from the Sun, should be exempt is open (OQ-DT-11). ${KARAKAS} Base facts: (kāraka, D1), (Sun, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'career.karaka.with-benefic@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'A planet that signifies work counts in favour when it shares a sign with a benefic. Parashara says a house or planet prospers in benefic company.',
    sources: ['BPHS 11.14', 'PD 15.17', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'supports' per (career kāraka, natural benefic) in the same sign (11.14 'śubhair yuto'). ${MALEFIC_BPHS} ${KARAKAS} ${ASSOC} ${MOON_FRAME}`,
  },
  {
    rule: 'career.karaka.with-malefic@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'A planet that signifies work counts against when it shares a sign with a malefic. Parashara says a planet afflicted in this way gives less; Mercury with a malefic is itself counted as one.',
    sources: ['BPHS 11.16', 'BJ 2.5', 'PD 15.17', 'BPHS 12.11'],
    shown: {
      'BPHS 11.16': {
        en: 'A house is afflicted when its planets are afflicted, and its results suffer.',
        omitted: true,
      },
    },
    interpretation: `Aspect-rung 'afflicts' per (career kāraka, natural malefic) in the same sign (11.15-16 read as pīḍita, editorial). Mercury joined with a malefic counts as a malefic itself (BJ 2.5b, and BPHS 3.11), so Mercury made cruel by a malefic other than the kāraka afflicts a conjoined kāraka; the kāraka whose own company made Mercury cruel is not afflicted by it. ${MALEFIC_BPHS} ${MALEFIC_BESIDE} ${KARAKAS} ${ASSOC} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ career: strength (until M5)
  {
    rule: 'career.strength.10th-lord-strong@1',
    family: 'strength',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Parashara reads a strong lord of the tenth house as good for work and standing. We measure strength by the six-fold planetary strength of the classical texts. The finding is shown, but it does not change the overall reading.',
    sources: ['BPHS 21.2'],
    interpretation: `Dignity-rung 'supports' when the lord of the 10th meets its Shadbala minimum (21.2 'sabale karmabhāveśe', the 10th lord strong). Base fact: (10th lord, D1); Shadbala is a D1 fact of the graha, the same in both frames. ${SHADBALA} ${MOON_FRAME}`,
  },
  {
    rule: 'career.strength.10th-lord-weak@1',
    family: 'strength',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Parashara says that when the lord of the tenth house lacks strength, your work may meet obstacles. We measure strength by the six-fold planetary strength of the classical texts. The finding is shown, but it does not change the overall reading.',
    sources: ['BPHS 21.3'],
    interpretation: `Dignity-rung 'afflicts' when the lord of the 10th is below its Shadbala minimum (21.3a 'balona', the 10th lord lacking strength). Base fact: (10th lord, D1); Shadbala is a D1 fact of the graha, the same in both frames. The dignity readings of weakness stay with career.bhavesh.10th-lord-debilitated@1 and -combust@1. ${SHADBALA} ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ career: vargottama (section 3.3)
  {
    rule: 'career.bhavesh.vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review.",
    sources: ['BJ 1.14'],
    interpretation:
      "Emitted by the framework (frames/dedupe.ts applyVargottama, decision-tables.md section 3.3), not by a rule function: when the 10th lord (lagna frame) has the same sign in D9 and D1, one dignity-rung 'supports' match with base facts {(lord, D1), (lord, D9)} is added to the lagna frame. BJ 1.14a calls vargottama navamshas auspicious. No match when the D1 dignity is debilitated or enemy (OQ-DT-6); the graha is still listed. Editorial choice (OQ-DT-6): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: VARGOTTAMA_DISPUTE,
  },
  {
    rule: 'career.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review. When a planet that signifies work also rules your tenth house, it is counted once, as the tenth lord.",
    sources: ['BJ 1.14', 'PD 15.17'],
    interpretation:
      "As career.bhavesh.vargottama@1, for each career kāraka (the Sun, Mercury, Jupiter, Saturn; per-karaka mode, section 2.4). If the kāraka is also the 10th lord, the match counts under bhavesh only (section 2.2, subject-kind counting). Editorial choice (OQ-DT-6): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: VARGOTTAMA_DISPUTE,
  },
  // ------------------------------------------------------------------ career: timing
  {
    rule: 'career.bhava.dasha-of-10th-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "A Vimshottari period whose lord rules or sits in your tenth house is a period in which work and standing come to the fore. Parashara says the tenth lord's period brings honour in the king's assembly. Whether it reads as supported or as asking more patience depends on how that planet is placed; no dates of events are given.",
    sources: ['BPHS 48.6', 'BPHS 48.9', 'BPHS 48.17', 'BPHS 48.18-20', 'BJ 20.11'],
    interpretation:
      "Timing, not a table input (decision-tables.md section 10). A Vimshottari mahadasha or antardasha (MD/AD) activates career when its lord owns the 10th from the lagna (48.6b 'daśameśadaśākāle sammānaṃ nṛpasaṃsadi') or occupies it (editorial, as marriage timing). Direction, from the leans of timing/period-lines.ts (functional nature; natal house: kendra or trikona +, 2, 3, 6, 8, 11, 12 -; company of a 3rd/6th/11th lord -; 48.18b-20; 'śubhānām api', 48.19; lacking strength -), with career's two additions (section 10.2 item 2): the 10th lord joined by the 5th or 9th lord is + (48.9), and the 10th lord in the lagna with the lagna lord in the 10th is + for both (48.17b-18a, joint). There is no malefic-occupant lean for career and no caution. The house mapping is editorial: 48.8 defines no good or bad house. Not used: the maraka clause of 48.19. Periods are windows with a direction, never events or dates.",
  },
  {
    rule: 'career.karaka.dasha-of-karaka@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'A Vimshottari period of the Sun, Mercury, Jupiter or Saturn, the planets that signify work, brings work matters forward. When the planet neither rules nor sits in your tenth house, the line says it is a period of that planet only. No dates of events are given.',
    sources: ['BPHS 32.34', 'BPHS 70.2', 'BPHS 48.9', 'BPHS 48.17', 'BJ 20.11', 'PD 15.17'],
    interpretation:
      "Timing, not a table input. An MD or AD of a career kāraka activates career: the Sun, Mercury, Jupiter and Saturn (Phaladeepika 15.17, draft; BPHS 32.34 names Mercury alone for the 10th, and 70.2b gives Mercury 'vāṇijyakarma vṛttiś ca', trade, work and livelihood). With four kārakas, four of the nine period lords activate career whatever the chart, so a line whose lord is only a kāraka (it neither owns nor occupies the 10th) is labelled 'kāraka period only', ranking the kāraka below the house and its lord (decision-tables.md section 10.2, OQ-DT-12). Direction: the same leans as career.bhava.dasha-of-10th-lord-or-occupant@1 (48.9, 48.17b-18a, BJ 20.11 for lack of strength), computed per period lord. The four kārakas are an owner decision on Phaladeepika 15.17 (decision-tables.md section 11.6), at review status draft (OQ-DT-16).",
  },
  neechaBhangaRecord({
    rule: 'career.bhavesh.10th-lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'career.bhavesh.10th-lord-debilitated@1',
    subject: 'the lord of the 10th',
    who: 'the tenth lord',
    what: 'your work',
  }),
  neechaBhangaRecord({
    rule: 'career.yoga.10th-lord-debilitated-malefics-neecha-bhanga@1',
    family: 'yoga',
    frames: ['lagna', 'moon'],
    target: 'career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th@1',
    subject: 'the lord of the 10th (the debilitated lord of BPHS 21.18)',
    who: 'the tenth lord',
    what: 'your work',
  }),
  neechaBhangaRecord({
    rule: 'career.karaka.neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna', 'moon'],
    target: 'career.karaka.debilitated-or-enemy@1',
    subject: 'a career kāraka (the Sun, Mercury, Jupiter or Saturn)',
    who: 'a planet that signifies work',
    what: 'your work',
  }),
];
