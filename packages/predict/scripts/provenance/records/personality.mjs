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
];
