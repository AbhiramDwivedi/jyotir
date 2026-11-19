/** The personality provenance records (see ../records.mjs). */
import { MALEFIC_BPHS, MALEFIC_BESIDE, ASPECT, MOON_FRAME, neechaBhangaRecord } from './shared.mjs';

/** BPHS 12.1 is two rules; each record shows only its own half (R1a B1). */
const AFFLICT_12_1 = {
  en: 'The lord of the body (the lagna lord) with a malefic, or gone to the 8th, 6th or 12th, takes away bodily happiness.',
  omitted: true,
};
const KENDRA_12_1 = {
  en: 'The lagna lord placed in a kendra or a trikona always gives bodily happiness.',
  omitted: true,
};

/** @typedef {{rule:string,family:string,frames:string[],direction:string,noteEn:string,sources:string[],shown?:Record<string,{en:string,omitted:boolean}>,interpretation:string,exceptions?:string[],disputes?:{id:string,choice:string,why:string}[],tests?:string[]}} Rec */

/** @type {Rec[]} */
export const RECORDS = [
  // ------------------------------------------------------------------ personality: bhava (house 1 / the Moon's sign)
  {
    rule: 'personality.bhava.benefic-in-1st@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your first house counts in favour, read from the lagna and from the Moon. When counting from the Moon, the Moon itself is the starting point and is not counted as sitting there.',
    sources: ['BPHS 12.4', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match per natural benefic in the 1st house of the frame (12.4 'lagne saumye surūpaḥ', 'saumyakhetair yute … dehasukhānvitaḥ'). ${MALEFIC_BPHS} decision-tables.md section 7.2 names BJ 2.5b for 'cruel'; BJ 2.5b agrees with BPHS 3.11 on the seven grahas and is silent on the nodes, so the BPHS set is used for these BPHS verses. In the Moon frame the Moon is the anchor and is not an occupant. ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhava.malefic-in-1st@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Each natural malefic in your first house counts against, even when a benefic also looks at the house, because this verse names no such condition; the reading then shows both sides.',
    sources: ['BPHS 12.4', 'BPHS 12.3', 'BPHS 12.11'],
    interpretation: `One placement-rung 'afflicts' match per natural malefic in the 1st house of the frame (12.4 'krūre rūpavivarjitaḥ'; 12.3 'krūragrahair … yute'). 12.4's clause has no benefic condition, so the match stands even when a benefic also aspects (the family then shows the contradiction). ${MALEFIC_BPHS} In the Moon frame the Moon is the anchor, not an occupant. ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhava.benefic-aspects-1st@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your first house counts in favour, read from the lagna and from the Moon.',
    sources: ['BPHS 12.4', 'BPHS 12.11'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the sign of the 1st house of the frame (12.4 'saumyakhetair … dṛṣṭe lagne'). ${ASPECT} ${MALEFIC_BPHS} ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhava.malefic-aspects-1st-without-benefic@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      "A malefic's glance on the first house counts against only when no benefic also looks at it, as the verse itself says. The verse names both the lagna and the Moon, so both are read.",
    sources: ['BPHS 12.3', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic casting graha drishti on the 1st house of the frame, only when no benefic aspects it (12.3 'krūragrahair dṛṣṭe … śubhadṛṣṭivihīne'). With a benefic aspect present this rule is silent, by the verse's own condition. 12.3 names 'the lagna or the Moon', so both frames are classical here. ${ASPECT} ${MALEFIC_BPHS}`,
  },
  // ------------------------------------------------------------------ personality: bhavesh (lagna lord / lord of the Moon's sign)
  {
    rule: 'personality.bhavesh.lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      "Varahamihira grades a planet's good as complete when exalted, three-quarters in moolatrikona and half in its own sign; we count those three, and not a friend's sign. If the lord is combust, the combustion decides instead.",
    exceptions: ['personality.bhavesh.lord-combust@1'],
    sources: ['BJ 20.11', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'supports' when the 1st lord of the frame is exalted, in moolatrikona or in its own sign: BJ 20.11 grades these complete, three-quarters and half; a friend's sign (a quarter) does not fire. Mirrors decision-tables.md worked example P1 ('own sign: supports (dignity)'). Base fact: (lord, D1). Combustion overrides it (personality.bhavesh.lord-combust@1). ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhavesh.lord-debilitated-or-enemy@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Where the verse says such a lord causes illness, we speak only of a tendency to minor ailments, never of a diagnosis.',
    sources: ['BPHS 12.2', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when the 1st lord of the frame is debilitated or in an enemy's sign (12.2 'nīce śatrubhe'). The verse's result ('rogakṛd', causes illness) is rendered only as a tendency (plan section 2). Base fact: (lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhavesh.lord-combust@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The verse names combustion as a weakness of the lagna lord but does not say what happens when the lord is also in its own sign or exalted; we let the combustion decide. The Sun, as lord of a Leo lagna, is never combust.',
    sources: ['BPHS 12.2', 'BPHS 12.11'],
    interpretation: `Exception-rung 'afflicts' with exceptionOf = personality.bhavesh.lord-own-or-exalted@1 when the 1st lord is combust (12.2 'astaṅgata'), the single combustion encoding of decision-tables.md section 2 (OQ-DT-2). The Sun as lagna lord (Leo) is never combust. Base fact: (lord, D1). ${MOON_FRAME}`,
    disputes: [
      {
        id: 'OQ-DT-2',
        choice: 'combustion on the exception rung, overriding own-sign or exalted dignity',
        why: 'BPHS 12.2 names combustion as an affliction but says nothing on how it meets own sign',
      },
    ],
  },
  {
    rule: 'personality.bhavesh.lord-in-kendra-or-trikona@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The lord of your first house in an angle or a house of fortune (the first, fourth, fifth, seventh, ninth or tenth) counts in favour, read from the lagna and from the Moon.',
    sources: ['BPHS 12.1', 'BPHS 12.11'],
    shown: { 'BPHS 12.1': KENDRA_12_1 },
    interpretation: `Placement-rung 'supports' when the 1st lord of the frame occupies house 1, 4, 5, 7, 9 or 10 of that frame (12.1b 'kendre koṇe sthito 'ṅgeśaḥ'). Base fact: (lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhavesh.lord-in-dusthana@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      "The verse can be read two ways: the lagna lord with a malefic or in the sixth, eighth or twelfth house, as two separate conditions, or as one joint condition. We read them as separate. Unlike the verse on the seventh lord, this one makes no exception for the lord's own sign.",
    sources: ['BPHS 12.1', 'BPHS 12.11'],
    shown: { 'BPHS 12.1': AFFLICT_12_1 },
    interpretation: `Placement-rung 'afflicts' when the 1st lord occupies house 6, 8 or 12 of the frame (12.1a 'aṣṭārivyayago'). 12.1a's 'sapāpaḥ' is read as a separate alternative (personality.bhavesh.lord-with-malefic@2). Unlike 18.2 the verse has no own-sign exception, so none is applied; dignity decides on its higher rung anyway. Base fact: (lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhavesh.lord-with-malefic@2',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Each malefic sharing a sign with the lagna lord counts against; this is the first of the two conditions the verse names, read on its own. When counting from the Moon, the Moon itself is not counted as company.',
    sources: ['BPHS 12.1', 'BPHS 12.11'],
    shown: { 'BPHS 12.1': AFFLICT_12_1 },
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic sharing the 1st lord's sign (12.1a 'sapāpo dehapaḥ', the lord of the body with a malefic). ${MALEFIC_BPHS} ${MALEFIC_BESIDE} In the Moon frame the Moon itself (the anchor) is not counted as company. Base facts: (1st lord, D1) then (malefic, D1), the lord first as the subject (decision-tables.md section 2.2 item 1); version 1 listed the malefic only. ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ personality: yoga
  {
    rule: 'personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
    family: 'yoga',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The verse names Mercury, Jupiter and Venus outright, so they count here whatever company Mercury keeps.',
    sources: ['BPHS 12.5', 'BPHS 12.11'],
    interpretation: `Placement-rung 'supports' when the 1st lord of the frame is Mercury, Jupiter or Venus and occupies house 1, 4, 5, 7, 9 or 10 of the frame (12.5). The verse names the grahas, so their natural nature (Mercury's company, BPHS 3.11) is not consulted. The yoga family is not an input of personality@0.2.0-draft, so this is shown, not tabled. The verse's 'dīrghāyuḥ' (long-lived) is never rendered (plan section 2); the product says intelligent, prosperous and well regarded. ${MOON_FRAME}`,
  },
  // ------------------------------------------------------------------ personality: karaka (Sun, Moon)
  {
    rule: 'personality.karaka.sun-or-moon-dignified@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'The Sun stands for the self and the Moon for the mind, so each counts in favour when exalted, in moolatrikona or in its own sign; this needs no birth time. When the Sun or the Moon also rules your lagna, it is counted once, as the lagna lord.',
    sources: ['BJ 20.11', 'BPHS 32.34', 'BJ 2.1'],
    interpretation:
      "Dignity-rung 'supports', one match each for the Sun (karaka of the 1st, BPHS 32.34; the soul, BJ 2.1a) and the Moon (the mind, BJ 2.1a) when exalted, in moolatrikona or in own sign (BJ 20.11 complete, three-quarters, half). Lagna-independent, evaluated once in the lagna frame (also with an unknown time). The waning Moon is not used here: BJ 2.5b classes it malefic but says nothing about it as karaka of the mind (handoff M3b open issues). Same graha as the 1st lord (Leo: Sun; Cancer: Moon): counted under bhavesh (section 2.2).",
  },
  {
    rule: 'personality.karaka.sun-or-moon-debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      "The Sun or the Moon counts against when debilitated or in an enemy's sign. The Moon treats no planet as an enemy, so for the Moon only debilitation, in Scorpio, counts.",
    sources: ['BJ 20.11', 'BPHS 32.34', 'BJ 2.1'],
    interpretation:
      "Dignity-rung 'afflicts', one match each for the Sun or the Moon when debilitated or in an enemy's sign (BJ 20.11 'little', 'fruitless'). The Moon has no natural enemies, so for the Moon only debilitation (Scorpio) fires. Lagna-independent, evaluated in the lagna frame.",
  },
  {
    rule: 'personality.bhavesh.vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review.",
    sources: ['BJ 1.14'],
    interpretation:
      "Emitted by the framework (decision-tables.md section 3.3) for the lagna lord when it is vargottama: one dignity-rung 'supports' match {(lord, D1), (lord, D9)} in the lagna frame (BJ 1.14a). Personality evaluates no D9 frame, so nothing is dropped; the D9 chart is read only to find vargottama (handoff M3b A20). No match when the D1 dignity is debilitated or enemy (OQ-DT-6). Editorial choice (OQ-DT-6, finding F02): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6; finding F02 of the second independent set): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
      },
    ],
  },
  {
    rule: 'personality.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review. When the Sun or the Moon also rules your lagna, it is counted once, as the lagna lord.",
    sources: ['BJ 1.14'],
    interpretation:
      "As personality.bhavesh.vargottama@1, for the Sun and the Moon as karakas; counted under bhavesh when the karaka is also the lagna lord (section 2.2). Editorial choice (OQ-DT-6, finding F02): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6; finding F02 of the second independent set): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
      },
    ],
  },
  neechaBhangaRecord({
    rule: 'personality.bhavesh.lord-neecha-bhanga@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    target: 'personality.bhavesh.lord-debilitated-or-enemy@1',
    subject: 'the lord of the 1st',
    who: 'the lagna lord',
    what: 'the self',
  }),
  neechaBhangaRecord({
    rule: 'personality.karaka.sun-or-moon-neecha-bhanga@1',
    family: 'karaka',
    frames: ['lagna'],
    target: 'personality.karaka.sun-or-moon-debilitated-or-enemy@1',
    subject: 'the Sun or the Moon, the kārakas of the self',
    who: 'the Sun or the Moon',
    what: 'the self',
  }),
  // ------------------------------------------------------------------ personality: yoga (U2)
  ...[
    [
      'ruchaka',
      'Mars',
      '75.3-7',
      'Parashara describes Ruchaka as energetic and strong, a protector of others',
    ],
    [
      'bhadra',
      'Mercury',
      '75.8-12',
      'Parashara describes Bhadra as wise and learned, able to please those around',
    ],
    [
      'hamsa',
      'Jupiter',
      '75.13-16',
      'Parashara describes Hamsa as fair-spoken, wise and happy, a protector of the land',
    ],
    [
      'malavya',
      'Venus',
      '75.17-19',
      'Parashara describes Malavya as graceful and long-armed, a protector of a country who enjoys comfort',
    ],
    [
      'shasha',
      'Saturn',
      '75.20-22',
      'Parashara describes Shasha as brave, intelligent and shrewd, a commander who protects the land',
    ],
  ].map(([id, graha, verse, note]) => ({
    rule: `personality.yoga.${id}@1`,
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn: `${note}. It forms when ${graha} stands in its own sign or its sign of exaltation in a kendra from the lagna.`,
    sources: ['BPHS 75.1-2', `BPHS ${verse}`],
    interpretation: `Placement-rung 'supports' for the catalog yoga '${id}' (yogas/catalog.ts, found by rules/yogas.ts yogasOf): ${graha} in its own or exaltation sign and in a kendra from the lagna (75.1-2: strong, own or exalted sign, kendra; the description of the person is ${verse}). Counted from the lagna only: the from-the-Moon variants are popular practice, which BPHS 75 does not say. Tightened (editorial, frequency gate): the gate is 'strong' (rules/yogas.ts strongYogaGraha): the forming graha is not combust, not in the 6th, 8th or 12th, not debilitated unless classically cancelled, and at or above its Shadbala minimum (ADR 0013). Reason: the union of the personality yoga rules, measured on the real-sky sample (2,000 charts from the engine, test/real-sky-sample.ts), must stay at or under 30%; the verse reads strength as own or exalted sign in a kendra and names no further condition, so the gate is the editorial reading of 'strong' (75.1-2 says the graha is strong, balavan). Missing strength facts make the rule insufficient, never a guess. Found in 3.5% to 7.6% of the real-sky sample, under 1 chart in 7. Lagna frame only: the kendra count needs the lagna, so the rule is insufficient without the birth time. Base facts: ${graha} (D1).`,
  })),
  {
    rule: 'personality.yoga.durudhara@1',
    family: 'yoga',
    frames: ['moon', 'lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says that when planets stand on both sides of the Moon, in the signs just before and just after it, one enjoys comforts, is generous, and has wealth and good helpers.',
    sources: ['BPHS 37.7', 'BPHS 37.10'],
    interpretation: `Placement-rung 'supports' for the catalog yoga 'durudhara' (37.7 names it; 37.10 gives the result): one or more of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd from the Moon and one or more in the 12th from it; the Sun is excluded as the verse says. Gated 'flanks' (editorial tightening, frequency gate; was 'strong' on every forming graha): at least one graha in the 2nd from the Moon and at least one in the 12th from it pass rules/yogas.ts strongYogaGraha, the Moon itself is not gated, and a combust or weak third flanking graha does not break the yoga. strongYogaGraha means: not combust, not in the 6th, 8th or 12th, not debilitated unless classically cancelled, at or above its Shadbala minimum (ADR 0013). Reason: the union of the personality yoga rules must stay at or under 30% on the real-sky sample (test/real-sky-sample.ts); 0.9% of that sample, under 1 chart in 7. Missing strength facts make the rule insufficient. Read in the Moon frame; when the Moon stands in the lagna sign that frame merges into the lagna frame (decision-tables.md section 3.1) and the rule speaks there instead. Needs no birth time. ${MOON_FRAME} Base facts: the grahas on both sides of the Moon only (D1); the Moon is the pivot the yoga is read from, not a forming graha (finding F02).`,
  },
  {
    rule: 'personality.yoga.kemadruma@1',
    family: 'yoga',
    frames: ['moon', 'lagna'],
    direction: 'afflicts',
    noteEn:
      'Parashara says that when no planet other than the Sun stands in the second or twelfth house from the Moon, or when no planet other than the Moon stands in an angle from the lagna, the Moon is left unsupported, and one may feel alone or struggle for means. This is shown only when nothing in an angle from the Moon relieves it.',
    sources: ['BPHS 37.11-12'],
    interpretation: `Placement-rung 'afflicts' for the catalog yoga 'kemadruma' (37.11-12): the yoga forms by either of the verse's two routes. Route 1 ('चन्द्रादाद्यधनाऽन्त्यस्थो विना भानुं न चेद्ग्रहः कश्चित्'): none of Mars, Mercury, Jupiter, Venus, Saturn in the 1st, 2nd or 12th from the Moon (a graha with the Moon prevents it; the Sun, Rahu and Ketu do not count). Route 2 ('वा विना चन्द्रं लग्नात् केन्द्रगतोऽथ वा', owner decision 2026-11-19 from the e-text, raw_etexts 1ee0342b, lines 2975-2978): none of the Sun, Mars, Mercury, Jupiter, Venus, Saturn in a kendra (1, 4, 7, 10) from the lagna; only the Moon is excepted, so the Sun counts, and the nodes do not, as in route 1. The finding's reason says which route formed it and the reader text varies on it. Route 2 needs the lagna: with no birth time and route 1 failing the rule is insufficient (TIME_UNKNOWN); route 1 alone needs no birth time, and across a birth-time window the finding follows the detector per segment. 37.11-12 states no cancellation. The popular relief is recorded as the exception personality.yoga.kemadruma-cancelled, labelled popular tradition, and applies to either route. The rule itself matches the raw yoga; the cancellation is applied afterwards by that exception at the family level (owner decision). Real-sky sample (2,000 charts): route 1 alone gave raw 31.4%, net of the exception 3.8%; with route 2 raw 37.3%, net 6.4%. Moon frame; speaks in the lagna frame only when the Moon is in the lagna sign (section 3.1 merge). ${MOON_FRAME} Base facts: the Moon (D1).`,
  },
  {
    rule: 'personality.yoga.kemadruma-cancelled@1',
    family: 'yoga',
    frames: ['moon', 'lagna'],
    direction: 'modifies',
    noteEn:
      'In popular tradition, when a planet stands in an angle from the Moon, the unsupported Moon is not read as a hardship. Parashara states no such relief. The difficulty is then set aside, though this does not count as a strength.',
    sources: ['BPHS 37.11-12'],
    exceptions: ['personality.yoga.kemadruma@1'],
    interpretation: `Exception-rung 'modifies' over personality.yoga.kemadruma@1: the catalog yoga 'kemadruma-cancelled' (kemadruma holds and one or more of Mars, Mercury, Jupiter, Venus, Saturn in a kendra from the Moon). The exception fires only where the target fires in the same frame, and its match removes the target's match, so the next rung decides; it does not make the result favourable (spec section 2 step 2, section 6.6). Popular tradition (owner decision): 37.11-12 (raw_etexts 1ee0342, lines 2975-2978) states no cancellation; its clause about a kendra from the lagna is a second formation route, not a relief. The locator is cited only for the yoga being relieved; the relief itself is not classical and the reader text says so. Base facts: the grahas in kendra from the Moon (D1). ${MOON_FRAME}`,
  },
  ...[
    [
      'pravrajya',
      '79.2-4',
      'Parashara says that four or more strong planets in one house point to a life turned toward renunciation',
    ],
    [
      'pravrajya-janma-lord',
      '79.6-7',
      'Parashara says that when the lord of the Moon sign is seen by Saturn alone, a turn toward renunciation is indicated, by the strength of the two',
    ],
    [
      'pravrajya-tirthakrit',
      '79.14',
      'Parashara says that with Jupiter in the ninth house and Saturn aspecting the Moon, Jupiter and the lagna, one may found or lead a spiritual path',
    ],
    [
      'pravrajya-diksita-raja',
      '79.15',
      'Parashara says that Saturn alone in the ninth house, aspected by no planet, points to a formally initiated life of renunciation',
    ],
  ].map(([id, verse, note]) => ({
    rule: `personality.yoga.${id}@1`,
    family: 'yoga',
    frames: id === 'pravrajya-janma-lord' ? ['moon', 'lagna'] : ['lagna'],
    direction: 'modifies',
    noteEn: `${note}. We show it as a leaning in how you look at life, not as a prediction, and it does not change the overall reading.`,
    sources: [`BPHS ${verse}`],
    interpretation: `Placement-rung 'modifies' for the catalog yoga '${id}' (yogas/pravrajya-daridra.ts, found by rules/yogas.ts yogasOf; BPHS ${verse}). A 'modifies' match is shown as a line and never decides (family/evaluate.ts), the editorial choice for a withdrawn-life leaning that is neither favourable nor unfavourable (handoff yogas-in-readings, decision 3). Frequency in the 3,000-chart sample 0.1% to 8.7%. ${id === 'pravrajya-janma-lord' ? "The 'lord of the birth sign' is read as the lord of the Moon sign, speaking in the Moon frame (in the lagna frame only when the Moon is in the lagna sign). " : ''}Base facts: ${id === 'pravrajya-janma-lord' ? "the lord of the Moon's sign and Saturn (D1); the Moon is the pivot, not a forming graha (finding F08)." : 'the grahas the yoga names (D1).'}`,
  })),
];
