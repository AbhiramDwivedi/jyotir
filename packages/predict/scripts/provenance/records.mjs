/**
 * The M3b provenance records (one per rule version), written against the verses in
 * verses.mjs. gen-provenance.mjs turns them into packages/predict/provenance/*.json.
 * The M0b spec example (marriage.bhavesh.7th-lord-own-or-exalted@1) is not here: its
 * JSON is the spec example verbatim and is edited by hand only.
 * `interpretation` is the developers' account (rule ids, rungs, open questions); `noteEn` is
 * the reader's: one to three plain sentences, no software or process terms, shown in Why?.
 */

const MALEFIC_BPHS =
  'Malefic and benefic per BPHS 3.11 (FactsView.nature): the Sun, Mars, Saturn, Rahu, Ketu and the waning Moon (krishna paksha, profile north-indian@1) are malefic; Mercury is malefic when it shares a sign with any of them; the rest are benefic.';
const ASPECT =
  'Aspect = graha drishti of the engine (BPHS 26, whole-sign; node aspects are the profile’s).';
const MOON_FRAME =
  'The Moon frame applies BPHS 12.11 (the same results are to be read from the Moon), so the house is also counted from the Moon’s sign.';
const D9_FRAME =
  'The D9 frame applies BPHS 7.3a (the navamsha is where wives are considered): the same house, lord and occupants are read in the navamsha chart.';
const STRONG =
  "Strength (bala) is not computed before M5; until then 'strong' is satisfied only by own sign, moolatrikona or exaltation (decision-tables.md OQ-DT-5).";
const ASSOC =
  "Association rules list the associating grahas' base facts; the subject graha's own position is listed only when the rule also reads its dignity (handoff M3b A19).";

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
  // ------------------------------------------------------------------ marriage: bhava (house 7)
  {
    rule: 'marriage.bhava.benefic-in-7th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D9'],
    direction: 'supports',
    noteEn:
      'Each natural benefic in your seventh house counts in favour, read from the lagna, from the Moon and in the navamsa. Whether a planet is a benefic is always judged in the birth chart, even when the navamsa is read.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match per natural benefic occupying the 7th house of the frame (11.14 'śubhair yuto … bhāvo'; 11.15 declares the house's well-being). ${MALEFIC_BPHS} The nature is always judged in D1 (paksha and D1 company), also in the D9 frame. Base fact: (occupant, varga of the frame). ${MOON_FRAME} ${D9_FRAME}`,
  },
  {
    rule: 'marriage.bhava.benefic-aspects-7th@1',
    family: 'bhava',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'Each natural benefic whose glance falls on your seventh house counts in favour. Glances are read in the birth chart only, never in the navamsa, so this is counted from the lagna and from the Moon.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 12.11'],
    interpretation: `One aspect-rung 'supports' match per natural benefic casting graha drishti on the sign of the 7th house (11.14 'dṛṣṭo'; 11.15 'tadīkṣaṇavaśāt', by virtue of that aspect). ${ASPECT} ${MALEFIC_BPHS} Not evaluated in D9: aspects are D1 only. ${MOON_FRAME}`,
  },
  {
    rule: 'marriage.bhava.lord-in-or-aspecting-7th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D9'],
    direction: 'supports',
    noteEn:
      'The verse names the lord sitting in its house and the lord looking at it in one breath, so we give both the same weight as a benefic in the house. In the navamsa we count only the lord sitting in the seventh, not its glance; the verse does not forbid reading the glance there, and this is our choice.',
    sources: ['BPHS 11.14', 'BPHS 11.15', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `One placement-rung 'supports' match when the 7th lord of the frame occupies the 7th or (lagna and Moon frames only) casts graha drishti on it (11.14 'bhāvo vā patidṛṣṭayuk'). The verse names joining and aspect by the lord as one condition, so one rule and one rung: placement (editorial; OQ-DT-1 ranks aspect below placement, and this keeps the lord's relation to its house level with a benefic occupant). Base fact: (lord, varga of the frame). ${ASPECT} ${MOON_FRAME} ${D9_FRAME} Policy (editorial, not in the verse; finding F01 of the second independent set): graha drishti is not read in vargas, so in the D9 frame only the lord's occupation of the D9 7th counts, never its aspect. 11.14 'patidṛṣṭayuk' names the aspect without limiting it to D1, and 7.3a sends wives to the navamsha, so reading the lord's aspect in D9 is a defensible alternative; the engine computes aspects (BPHS 26) for D1 only, and the rule keeps one aspect convention for all rules (marriage.bhava.benefic-aspects-7th@1 is not evaluated in D9 either).`,
  },
  {
    rule: 'marriage.bhava.malefic-in-7th@1',
    family: 'bhava',
    frames: ['lagna', 'moon', 'D9'],
    direction: 'afflicts',
    noteEn:
      "Only a malefic actually sitting in the seventh house counts; the verse says nothing of a malefic's glance, so that is not counted.",
    sources: ['BPHS 18.16', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `One placement-rung 'afflicts' match per natural malefic occupying the 7th house of the frame (18.16 'kalatre … pāpagrahasamanvite'). ${MALEFIC_BPHS} Conjunction (occupation) only: 18.16 does not mention aspect, and malefic aspect on the 7th has no located verse (OQ-DT-7), so it is not a rule. The product renders 18.16's 'bhāryāhāni' only as strain in married life, never as loss of the spouse (plan section 2). ${MOON_FRAME} ${D9_FRAME}`,
  },
  // ------------------------------------------------------------------ marriage: bhavesh (7th lord)
  {
    rule: 'marriage.bhavesh.7th-lord-debilitated-or-enemy@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon', 'D9'],
    direction: 'afflicts',
    noteEn:
      "The verse also names a lord 'without strength'; planetary strength is not yet weighed in these readings, so only debilitation and an enemy's sign are counted. Combustion, also named in the verse, is read on its own.",
    sources: ['BPHS 18.5', 'BPHS 7.3', 'BPHS 12.11'],
    interpretation: `Dignity-rung 'afflicts' when the 7th lord of the frame is debilitated or in an enemy's sign (18.5 'nīce śatrugṛhe'). D1 frames read Facts dignity (natural relationship); the D9 frame reads the sign-level dignity of the lord's D9 sign (FactsView.dignityIn). 'Without strength' (nirbale) is not used before M5. Combustion is the separate exception rule marriage.bhavesh.7th-lord-combust@1. Base fact: (lord, varga of the frame). ${MOON_FRAME} ${D9_FRAME}`,
  },
  {
    rule: 'marriage.bhavesh.7th-lord-combust@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The verse names combustion as a weakness of the seventh lord but does not say what happens when the lord is also in its own sign or exalted. We let the combustion decide, so a combust lord is not also counted as well placed.',
    sources: ['BPHS 18.5', 'BPHS 12.11'],
    interpretation: `Fires when the 7th lord is combust (18.5 'aste', set). Encoded once, as decision-tables.md section 2 requires: one exception-rung 'afflicts' match with exceptionOf = marriage.bhavesh.7th-lord-own-or-exalted@1, which removes that rule's match if it fired (listed in overriddenBy) and otherwise still decides the family on the exception rung (OQ-DT-2). Combustion is a D1 fact, so no D9 frame. Base fact: (lord, D1). ${MOON_FRAME}`,
    disputes: [
      {
        id: 'OQ-DT-2',
        choice: 'combustion on the exception rung, overriding own-sign or exalted dignity',
        why: 'BPHS 18.5 names combustion as an affliction but says nothing on how it meets own sign; decision-tables.md section 2 fixes one encoding',
      },
    ],
  },
  {
    rule: 'marriage.bhavesh.7th-lord-in-dusthana@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'The verse makes its own exception: a lord in the sixth, eighth or twelfth house that is in its own sign or exalted is not counted against.',
    sources: ['BPHS 18.2', 'BPHS 12.11'],
    interpretation: `Placement-rung 'afflicts' when the 7th lord occupies the 6th, 8th or 12th house of the frame, unless it is in its own sign, moolatrikona or exaltation (18.2 'vinā svarkṣaṃ … tathā tuṅgādikaṃ vinā'): the verse's own exception, so the rule is silent then rather than overridden. Base fact: (lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'marriage.bhavesh.7th-lord-with-benefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'supports',
    noteEn:
      'The verse can be read two ways: the lord joined or aspected by benefics, or else strong; or joined or aspected by benefics and also strong. We follow the second reading, and since planetary strength is not yet weighed, we count the lord as strong only in its own sign, moolatrikona or exaltation.',
    sources: ['BPHS 18.4', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'supports' when the 7th lord shares a sign with a natural benefic or receives a benefic's graha drishti, and is strong (18.4 'śubhair yukto dṛṣṭo vā balasaṃyutaḥ'). ${STRONG} ${MALEFIC_BPHS} One match listing the lord and every associating benefic. ${ASSOC} Association is on the aspect rung (editorial, OQ-DT-1). ${MOON_FRAME}`,
  },
  {
    rule: 'marriage.bhavesh.7th-lord-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      "The verse speaks of the lord 'joined' with malefics, so only a malefic sharing its sign counts, not one that merely glances at it.",
    sources: ['BPHS 18.16', 'BPHS 12.11'],
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic sharing the 7th lord's sign (18.16 'tatpatau vāpi pāpagrahasamanvite'; samanvita = joined, so conjunction only). ${MALEFIC_BPHS} ${ASSOC} Base fact: (malefic, D1). When the lord is a malefic itself it is not its own company. ${MOON_FRAME}`,
  },
  {
    rule: 'marriage.bhavesh.d9-7th-lord-own-or-exalted@1',
    family: 'bhavesh',
    frames: ['D9'],
    direction: 'supports',
    noteEn:
      'The lord of the seventh house of the navamsa is read as in the birth chart: its own sign, moolatrikona or exaltation counts in favour. When the planet stands in the same sign in both charts, it is counted once, as vargottama, and not twice.',
    sources: ['BPHS 18.1', 'BPHS 7.3'],
    interpretation: `The D9 counterpart of marriage.bhavesh.7th-lord-own-or-exalted@1 (whose frames are fixed by the M0b example): dignity-rung 'supports' when the lord of the 7th of the D9 chart has, in its D9 sign, own sign, moolatrikona or exaltation by sign (FactsView.dignityIn, facts/dignity.ts). Moolatrikona counts as own sign, as in the D1 rule. When the lord is vargottama this match is dropped by decision-tables.md section 3.3 and the D1 vargottama finding counts it. Base fact: (lord, D9). ${D9_FRAME}`,
  },
  // ------------------------------------------------------------------ marriage: karaka (Venus)
  {
    rule: 'marriage.karaka.venus-dignified@1',
    family: 'karaka',
    frames: ['lagna', 'D9'],
    direction: 'supports',
    noteEn:
      "Varahamihira grades a planet's good as complete when exalted, three-quarters in moolatrikona and half in its own sign; we count those three, and not a friend's sign, which he grades at a quarter. When Venus also rules your seventh house, it is counted once, as the seventh lord.",
    exceptions: ['marriage.karaka.venus-combust@1'],
    sources: ['BJ 20.11', 'BPHS 32.34', 'BPHS 7.3'],
    interpretation:
      "Dignity-rung 'supports' when Venus, the karaka of the 7th (32.34), is exalted, in moolatrikona or in its own sign: BJ 20.11 grades the good of a graha in these as complete, three-quarters and half; a friend's sign (a quarter) does not fire. The lagna frame reads the D1 dignity; it needs no lagna, so it is evaluated with an unknown time too. The D9 frame reads Venus's D9 sign (sign-level dignity) and is dropped for a vargottama Venus (section 3.3). Base fact: (Venus, D1) or (Venus, D9). Same graha as the 7th lord (Aries, Scorpio lagna): counted under bhavesh (section 2.2).",
  },
  {
    rule: 'marriage.karaka.venus-debilitated-or-enemy@1',
    family: 'karaka',
    frames: ['lagna', 'D9'],
    direction: 'afflicts',
    noteEn:
      "Varahamihira says a planet in an enemy's sign gives little and a debilitated one gives nothing, and Parashara says a karaka without strength takes away happiness in marriage. We read both in the birth chart and in the navamsa.",
    sources: ['BJ 20.11', 'BPHS 18.18', 'BPHS 32.34'],
    interpretation:
      "Dignity-rung 'afflicts' when Venus is debilitated or in an enemy's sign: BJ 20.11 grades these 'fruitless' and 'little'; BPHS 18.18 makes a karaka devoid of strength ('kārako balahīnaḥ') take away marital happiness. Lagna frame: D1 dignity; D9 frame: sign-level dignity of Venus's D9 sign. Base fact: (Venus, varga).",
  },
  {
    rule: 'marriage.karaka.venus-combust@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      'Varahamihira says a planet too close to the Sun gives nothing. He does not say how that meets Venus in its own sign or exalted, so we let the combustion decide, as for the seventh lord.',
    sources: ['BJ 20.11', 'BPHS 32.34'],
    interpretation:
      "Exception-rung 'afflicts' with exceptionOf = marriage.karaka.venus-dignified@1 when Venus is combust: BJ 20.11 'arkagaiḥ' (gone to the Sun) gives fruitless results, so a combust Venus's own-sign or exalted match is removed and the combustion decides. Same encoding as the 7th-lord combustion rule (decision-tables.md section 2, OQ-DT-2). Base fact: (Venus, D1).",
    disputes: [
      {
        id: 'OQ-DT-2',
        choice: 'combustion on the exception rung, overriding own-sign or exalted dignity',
        why: "BJ 20.11 ranks 'arkaga' with debilitation as fruitless; how it meets own sign is our encoding",
      },
    ],
  },
  {
    rule: 'marriage.karaka.benefic-in-7th-from-venus@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says the spouse is also read from the seventh sign counted from Venus. We judge that sign as a house is judged: each benefic in it counts in favour.',
    sources: ['BPHS 32.23', 'BPHS 11.14'],
    interpretation: `Placement-rung 'supports', one match per natural benefic occupying the 7th sign counted from Venus (32.23 'dārāḥ śukrāc ca saptame': the wife from the 7th from Venus), judged as a house is by 11.14 (joined by benefics). ${MALEFIC_BPHS} Lagna-independent (counted from Venus's D1 sign). Base fact: the occupant only, as decision-tables.md section 2.2 names for this rule; Venus is the reference point, like a frame anchor.`,
  },
  {
    rule: 'marriage.karaka.malefic-in-7th-from-venus@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      'Parashara says the spouse is also read from the seventh sign counted from Venus. We judge that sign as the seventh house is judged: each malefic in it counts against.',
    sources: ['BPHS 32.23', 'BPHS 18.16'],
    interpretation: `Placement-rung 'afflicts', one match per natural malefic occupying the 7th sign from Venus (32.23), judged as the 7th house is by 18.16 (joined with malefics). ${MALEFIC_BPHS} Base fact: the occupant only.`,
  },
  // ------------------------------------------------------------------ marriage: yoga
  {
    rule: 'marriage.yoga.moon-7th-lord-12th-weak-karaka@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'afflicts',
    noteEn:
      "All three conditions must hold together. The verse does not say whether the twelfth is counted from the lagna or from the seventh house; we count it from the lagna. Since planetary strength is not yet weighed, Venus counts as 'devoid of strength' when debilitated, in an enemy's sign or combust.",
    sources: ['BPHS 18.18'],
    interpretation:
      "Placement-rung 'afflicts' when all three hold (18.18): the Moon occupies the 7th from the lagna, the 7th lord occupies the 12th, and Venus (the karaka, 32.34) is devoid of strength. Before M5 'devoid of strength' is read as debilitated, in an enemy's sign or combust (the conditions BJ 20.11 grades little or fruitless). The yoga family is not an input of marriage@0.2.0-draft, so this is shown, not tabled. Base facts: Moon, the 7th lord, Venus (D1).",
  },
  // ------------------------------------------------------------------ marriage: vargottama (section 3.3)
  {
    rule: 'marriage.bhavesh.vargottama@1',
    family: 'bhavesh',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review.",
    sources: ['BJ 1.14'],
    interpretation:
      "Emitted by the framework (frames/dedupe.ts applyVargottama, decision-tables.md section 3.3), not by a rule function: when the 7th lord (lagna frame) has the same sign in D9 and D1, one dignity-rung 'supports' match with base facts {(lord, D1), (lord, D9)} is added to the lagna frame and the lord's D9 dignity match is dropped. BJ 1.14a calls vargottama navamshas auspicious. No match when the D1 dignity is debilitated or enemy (OQ-DT-6); the graha is still listed. Editorial choice (OQ-DT-6, finding F02): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6; finding F02 of the second independent set): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
      },
    ],
  },
  {
    rule: 'marriage.karaka.vargottama@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Varahamihira calls a planet that stands in the same sign in the birth chart and the navamsa auspicious, and names no exception. We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review. When Venus also rules your seventh house, it is counted once, as the seventh lord.",
    sources: ['BJ 1.14'],
    interpretation:
      "As marriage.bhavesh.vargottama@1, for Venus as the karaka. If Venus is also the 7th lord, the match counts under bhavesh only (section 2.2). Editorial choice (OQ-DT-6, finding F02): a vargottama graha that is debilitated or in an enemy's sign in D1 gets no vargottama match and is listed only, although BJ 1.14a states no such exception.",
    disputes: [
      {
        id: 'OQ-DT-6',
        choice: 'no vargottama match for a debilitated or enemy-sign graha',
        why: 'Editorial (decision-tables.md section 3.3, OQ-DT-6; finding F02 of the second independent set): BJ 1.14a calls vargottama navamshas auspicious (śubha-phalāḥ) without exception, so a debilitated or enemy-sign vargottama graha could also get the match; we give none, because it would contradict the D1 dignity match on the same rung and base fact, and BJ 1.14 is silent on the case. The graha is still listed and the D1 affliction decides. Open for the human reviewer.',
      },
    ],
  },
  // ------------------------------------------------------------------ marriage: timing
  {
    rule: 'marriage.bhava.dasha-of-7th-lord-or-occupant@1',
    family: 'bhava',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "The period of the planet that rules or occupies your seventh house is when marriage matters come forward. Whether it reads as supported or as asking patience weighs the planet's role for your rising sign, the house it sits in and the planets it sits with; this weighing is ours, drawn from Parashara's chapters on periods.",
    sources: [
      'BPHS 48.1',
      'BPHS 48.5',
      'BPHS 48.8',
      'BPHS 48.12',
      'BPHS 48.18-20',
      'BPHS 32.35-37',
      'BPHS 34.2',
      'BPHS 34.3-4',
      'BPHS 18.5',
      'BPHS 18.16',
      'BJ 20.11',
    ],
    interpretation:
      "Timing, not a table input. A Vimshottari mahadasha or antardasha (MD/AD) activates marriage when its lord owns the 7th from the lagna or occupies it (48.1: results of periods by placement and by the house lords' relations; 48.5 ties the 7th lord's period to the wife). Direction (editorial combination, recorded here), from four leans: (a) the lord's functional nature for the lagna (BPHS 34, functional-nature.json; 34.2-4): benefic +, malefic -, neutral, mixed or the nodes' conditional 0; (b) its natal house from the lagna: kendra or trikona (32.37 bhadra houses; 48.12) +, the 3rd, 6th, 8th or 11th (48.18b-20) and the 2nd or 12th (32.35-36 'cruel' houses) -; (c) joined in its D1 sign by a lord of the 3rd, 6th or 11th from the lagna, other than itself (48.18b 'triṣaḍāyādhipair yujām') -, else 0 (M3d, finding F05; conjunction only, as 'yuj' says; the lord's own rulership of those houses is already in (a) by 34.4); (d) Venus-only strength lean of marriage.karaka.dasha-of-venus@1, 0 here. 48.19 'śubhānām api kheṭānāṃ daśā pāpaphalapradā' (even of benefics the period gives evil): when (b) is the 3rd, 6th, 8th or 11th, or (c) leans -, a functional-benefic (a) is set to 0, so the placement or the company prevails over the benefic (M3d, finding F03). The 2nd and 12th are not in 48.18b-20, so they stay an ordinary lean; 48.8a's '[even of a malefic]' is supplied, not in the text, so a good place does not likewise override a functional malefic (that reading would leave functional nature no part, against 34.2 and 48.12). Combination: any + with any - gives 'mixed'; only + gives 'supports', only - 'afflicts'; all 0 'mixed'. A good place (b +) with an afflicting company (c -) is 'mixed': 32.37 'saṃyogamātreṇa hy aśubho 'pi śubho bhavet' lets the kendra or kona count against it. 'supports' is the record's nominal default; each window carries its own direction. 48.5 (see dispute M3B-T1): every period of the 7th lord carries a caution, worded only as care in married life. NOT used: 48.5's 'mṛtyuto bhayam' (fear of death) and the maraka clauses of 48.19 (plan section 2: no death timing). Periods are reported as windows with direction, never as events or certain dates. R1a (S1): two more leans for every period lord: (e) strength: debilitated, in an enemy's sign or combust leans - (18.5 names these for the 7th lord; BJ 20.11 grades them little or fruitless for any graha); (f) a natural malefic (3.11) occupying the 7th leans - (18.16, as the malefic-in-7th finding). R1a (S2): a lagna lord the functional table classes other than benefic (Taurus: Venus, also 6th lord) leans 0 and is called mixed, never a functional malefic (34.3).",
    disputes: [
      {
        id: 'M3B-T1',
        choice:
          '48.5 read as "the 7th lord’s period concerns the spouse and asks for care in married life": every 7th-lord window carries caution = true and the report adds a neutral sentence (care in married life); the direction still comes from 34 and 48.8/48.12/48.18-20',
        why: '48.5 states troubled results (strīpīḍā) for every 7th-lord period, which a caution honours without making every such period afflicting (that would override 48.12, which calls a kendra lord in a kona good, and the plan section 6.5 functional-nature direction). The verse’s mṛtyuto bhayam (fear of death) is excluded by plan section 2 and never rendered; nor is any health wording (STYLE.md)',
      },
    ],
  },
  {
    rule: 'marriage.karaka.dasha-of-venus@1',
    family: 'karaka',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      "Venus signifies marriage, so its periods bring marriage matters forward. Parashara gives Venus's own sub-period good results when Venus is well placed and strong; we apply those conditions to every Venus period, a wider reading that is open to review. Since planetary strength is not yet weighed, Venus counts as weak when debilitated, in an enemy's sign or combust.",
    sources: [
      'BPHS 32.34',
      'BPHS 70.3',
      'BPHS 60.1',
      'BPHS 60.4',
      'BPHS 48.8',
      'BPHS 48.18-20',
      'BPHS 18.5',
      'BPHS 32.35-37',
      'BPHS 34.2',
      'BJ 20.11',
    ],
    interpretation:
      "Timing, not a table input. A Venus MD or AD activates marriage: Venus is the 7th-house karaka (32.34) and the significator of marriage affairs (70.3 'bhṛgor vivāhakarmāṇi'); 60.1/60.4 give the Venus-Venus period good results, including the prosperity of wife and children, when Venus is in a kendra, trikona or the 11th and strong. Direction: the four-lean combination of marriage.bhava.dasha-of-7th-lord-or-occupant@1 (functional nature; natal house; company of a 3rd/6th/11th lord, 48.18b; 'śubhānām api', 48.19), with two Venus changes from 60.1: (1) the 11th counts as a good place (+) for Venus ('lābhe vā'), so it is not one of the 48.18b places that override a functional benefic; (2) strength lean (M3d, finding F04): 'balasaṃyukte' (endowed with strength) is a condition of 60.1's good result, so a Venus lacking strength leans - . Before M5 (no Shadbala) a lack of strength is read as debilitated, in an enemy's sign or combust: the markers 18.5 lists beside 'nirbale' and the proxy marriage.yoga.moon-7th-lord-12th-weak-karaka@1 already uses for 18.18's 'balahīna'; a Venus with none of them is not counted weak. The decision tables' positive proxy (own, moolatrikona, exaltation; decision-tables.md OQ-DT-5) is not used here: it gates an extra 'supports' match there, while here strength gates a support the place already gives. So a weak Venus in a good place is 'mixed', not 'supports'. A 3rd/6th/8th placement prevails over Venus's functional-benefic lean and gives 'afflicts' (48.19 'śubhānām api'; M3d, finding F03). Editorial generalisation (M3d): 60.1 speaks of Venus's own sub-period within its own period ('svāntargate śukre'); the rule reads its place and strength conditions for every Venus MD and AD, because activation comes from 32.34 and 70.3, which are not limited to that sub-period, and 60.1 is the only verse that states Venus-specific period conditions. Flagged for the human reviewer. Needs the lagna (functional nature and houses), so with an unknown time no window is given.",
  },
  // ------------------------------------------------------------------ marriage: popular tradition
  {
    rule: 'marriage.popular.mangal-dosha-moon-venus@1',
    family: 'popular',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'This is popular tradition, not a classical teaching. Parashara counts Mars from the lagna only and sets the dosha aside when a benefic joins or aspects Mars; the popular reckoning also counts from the Moon and Venus and drops that condition.',
    popularTradition: true,
    definition:
      'Mars in house 1, 4, 7, 8 or 12 counted separately from the lagna, from the Moon and from Venus, with no benefic condition (engine match/mangal.ts, popular block). Shown under "Popular tradition, not in classical texts"; never a decision-table input.',
    sources: ['BPHS 80.47'],
    interpretation:
      'Popular tradition, not classical. The classical rule (BPHS 80.47, cited here only for contrast) counts from the lagna only and is void with a benefic aspect or company; the popular reckoning adds the Moon and Venus as reference points and drops the benefic condition. The report states the definition, the frames in which it holds, and the classical state beside it. The verse’s result (harm to the spouse) is never rendered (plan section 2).',
  },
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
    interpretation: `Placement-rung 'afflicts' when the 1st lord occupies house 6, 8 or 12 of the frame (12.1a 'aṣṭārivyayago'). 12.1a's 'sapāpaḥ' is read as a separate alternative (personality.bhavesh.lord-with-malefic@1). Unlike 18.2 the verse has no own-sign exception, so none is applied; dignity decides on its higher rung anyway. Base fact: (lord, D1). ${MOON_FRAME}`,
  },
  {
    rule: 'personality.bhavesh.lord-with-malefic@1',
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    direction: 'afflicts',
    noteEn:
      'Each malefic sharing a sign with the lagna lord counts against; this is the first of the two conditions the verse names, read on its own. When counting from the Moon, the Moon itself is not counted as company.',
    sources: ['BPHS 12.1', 'BPHS 12.11'],
    shown: { 'BPHS 12.1': AFFLICT_12_1 },
    interpretation: `Aspect-rung 'afflicts', one match per natural malefic sharing the 1st lord's sign (12.1a 'sapāpo dehapaḥ', the lord of the body with a malefic). ${MALEFIC_BPHS} In the Moon frame the Moon itself (the anchor) is not counted as company. ${ASSOC} ${MOON_FRAME}`,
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
];
