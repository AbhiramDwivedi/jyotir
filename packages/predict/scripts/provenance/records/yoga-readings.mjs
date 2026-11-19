/**
 * Provenance records of the yoga rules in the career and health readings
 * (docs/handoff/yogas-in-readings.md, unit U2). Each rule reads the yoga section's findings
 * (rules/yoga-readings.ts); a rule that groups several yoga ids lists every verse of the group
 * as a source, and its first source is the rule's locator.
 */
const COMMON =
  'Placement-rung (editorial, as the other M6a yoga rules), lagna frame only, one combination match whose base facts are the forming grahas (D1). The finding is the yogas section’s (yogas/detect.ts, yogas/raja-extended.ts), read through rules/yogas.ts.';
const STRENGTH =
  'Strength gate (handoff decision 4, rules/yogas.ts strongYogaGraha): every forming graha is not combust, not in the 6th, 8th or 12th from the lagna, not debilitated unless classically cancelled (PD 7.26) and at or above its Shadbala minimum (ADR 0013); missing strength facts make the rule insufficient (TIME_UNKNOWN or FACT_NOT_COMPUTED), never a guess.';
const TIMING =
  'The verses give the result in the periods of the grahas that form the yoga; the natal finding is a supporting reading and the timing is not read here (editorial).';
const TENTH =
  'Career relevance cut (editorial: a yoga is read in the domain whose bhava it touches): at least one forming graha is the 10th lord from the lagna, stands in the 10th house, or casts graha drishti on the 10th house. Reason: the union of the career yoga rules found a chart in 36.6% of the real-sky sample (2,000 charts from the engine, test/real-sky-sample.ts) with the strength gates alone, against a target of 20%; the cut brings it to 29.1%.';
const SAMBANDHA_GATE =
  'Tightened (editorial, frequency): both lords must pass the strength gate above; the verses name no strength condition.';
const WATCH_GATE =
  'Tightened (editorial, frequency): the lagna lord must pass the strength gate above; the verses name no strength condition.';
const NEECHA_GATE =
  'Tightened (editorial, frequency): the debilitated graha must stand in a kendra or trikona from the lagna (a king-making cancellation is read where the graha has houses of strength), and at least one cancelling lord must pass the strength gate above; PD 7.26 names neither condition.';

export const RECORDS = [
  {
    rule: 'career.yoga.raja-yoga-strong@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says that when the lord of an angle and the lord of a trine join, stand in one another’s signs or look at each other, one rises in status and becomes known. It is counted here only when both lords are strong: in a kendra or trikona, not weak, not burnt up by the Sun, and at least one in its own or exalted sign.',
    sources: ['BPHS 34.11-12'],
    interpretation: `${COMMON} BPHS 34.11-12 (kendra and trikona lords joined, in one another's signs or in mutual aspect), with the dusthana exclusion of 34.15 as the catalog applies it (catalog id raja-yoga). ${STRENGTH} Tightened further (reason: the gate alone found the yoga in 24% of the ADR 0027 sample of 3,000 charts, the ungated yoga in 55%, and a rule must fire in under 1 chart in 7): every forming graha must stand in a kendra or trikona and at least one in its own, moolatrikona or exalted sign (BJ 20.11 grades those at half or more); the verse names no such condition, so this is editorial; 7.6% of the sample.  ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.yogakaraka-strong@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara calls a planet that rules both an angle and a trine a bringer of success, most of all when it stands in an angle or trine, and he says the same of Rahu or Ketu when linked to such a lord. It is counted here only when the planet is strong, stands in an angle or trine and is in its own or exalted sign.',
    sources: ['BPHS 34.13', 'BPHS 34.17'],
    interpretation: `${COMMON} BPHS 34.13 (one graha owning a kendra and a trikona; catalog id yogakaraka) and 34.17 (Rahu or Ketu in a kendra or trikona joined or aspected by the lord of the other kind; catalog id node-yogakaraka). ${STRENGTH} For the node case the forming grahas are the node and the linked lord. Tightened further (the gate alone found the finding in 33% of the sample, 51% ungated): the yogakaraka, or for a node the linked lord, must stand in a kendra or trikona (34.13 'viśeṣād': especially so there; a node stands in one by the finding itself) and in its own, moolatrikona or exalted sign (BJ 20.11); editorial; 13.3% of the sample.  ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.adhi@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara says that Mercury, Jupiter and Venus standing in the sixth, seventh and eighth houses from the Moon give a leader: a ruler, a minister or a commander, by the strength of the planets. Mantreswara reads the same combination from the lagna.',
    sources: ['BPHS 37.5', 'PD 6.42'],
    interpretation: `${COMMON} Catalog ids adhi (BPHS 37.5, counted from the Moon, any distribution of the three benefics over the 6th, 7th and 8th) and lagna-adhi (Phaladeepika 6.42, counted from the lagna). The grade by strength is not evaluated (as in the yogas section). The Moon-based finding needs no birth time, but the rule stays in the lagna frame like the other yoga rules, so it is insufficient without a lagna. PD 6.42 is cited from the catalog's English reading; its Devanagari is not transcribed (see the verse entry).  ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.raja-lords-watching-lagna@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara lists several ways in which the lords of the lagna, the tenth house and the other main houses, standing in their own or high signs or even weakened, look at the lagna; he reads these as a rise to authority.',
    sources: ['BPHS 39.19', 'BPHS 39.20', 'BPHS 39.21', 'BPHS 39.28', 'BPHS 39.29-30'],
    interpretation: `${COMMON} Catalog ids raja-debilitated-in-3-6-8 (39.19), raja-trika-lords-weak (39.20), raja-10th-lord-aspects-lagna (39.21), raja-trika-lord-debilitated-aspects-lagna (39.28), raja-lords-aspect-lagna (39.29-30): each is its own condition and any one makes the rule fire; the group is one rule so that it fires in under 1 chart in 7 (9.5% of the ADR 0027 sample) and every verse is listed. Their catalog meanings are rise to authority, rulership or standing; the yoga of 39.29-30 names the arudha, which the catalog reads only as the four lords aspecting the lagna.  ${WATCH_GATE} ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.raja-lords-meeting@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara describes several meetings of the lords of the lagna, the fourth, fifth, ninth and tenth houses, among them Jupiter at home in the ninth with the lord of the fifth, and reads them as a rise to authority and wide renown.',
    sources: ['BPHS 39.35', 'BPHS 39.36', 'BPHS 39.37', 'BPHS 39.38', 'BPHS 39.39'],
    interpretation: `${COMMON} Catalog ids raja-4th-10th-exchange (39.35), raja-lords-with-9th-lord (39.36), raja-4th-10th-with-trikona-lord (39.37), raja-5th-lord-in-kendra (39.38), raja-jupiter-9th-venus (39.39): any one makes the rule fire (39.39 is Jupiter in its own sign in the 9th, joined by Venus or by the lord of the 5th; Jupiter is then the 9th lord, so the finding is a meeting of the 9th and 5th lords when the 5th lord is the partner. It was removed in 6b4d9c1 because only Venus was read, which cannot touch the 10th, and is back now that the 5th-lord partner is detected: with a Cancer lagna Mars, lord of the 5th and 10th, joins Jupiter in Pisces and passes the relevance cut; the Venus-only finding never does); grouped so that it fires in under 1 chart in 7 (8.7% of the ADR 0027 sample).  ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.raja-sambandha@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara reads the lord of the eleventh house watching its own house with the tenth free of harm as a leading place at the court of those in power, and the lagna lord joined with the fifth lord in an angle or trine as friendship with them.',
    sources: ['BPHS 40.2', 'BPHS 40.15'],
    interpretation: `${COMMON} Catalog ids raja-sambandha-11th-lord (40.2) and raja-sambandha-1st-5th-lords (40.15), the ties to those in power. raja-sambandha-1st-10th-exchange (40.13) is not used: it repeats career.yoga.10th-and-lagna-lords-exchange. 12.1% of the ADR 0027 sample.  ${SAMBANDHA_GATE} ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.raja-exalted-and-benefics@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Parashara reads benefics well placed, several planets in their high signs, or a steady and much-watched lagna as high standing, even for one born into a modest family.',
    sources: ['BPHS 39.17', 'BPHS 39.43', 'BPHS 39.44-46', 'BPHS 39.47', 'BPHS 39.48'],
    interpretation: `${COMMON} Catalog ids raja-benefics-1-2-4 (39.17), raja-vargottama-lagna (39.43), raja-exalted-count (39.44-46: the catalog counts exalted grahas only, not the moolatrikona the verse also names), raja-exalted-benefic-kendra (39.47), raja-benefics-kendra-malefics-upachaya (39.48). 4.4% of the ADR 0027 sample.  ${TENTH} ${TIMING}`,
  },
  {
    rule: 'career.yoga.neecha-bhanga-raja@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Phaladipika says that when the fall of a planet is cancelled, because the lord of its fall sign or of its high sign stands in an angle from the lagna or the Moon, one rises as a king. It is counted here only when that planet is the lagna lord or the lord of the tenth house. Verse not yet checked against a printed edition.',
    sources: ['PD 7.26'],
    interpretation: `${COMMON} PD 7.26 'rājā bhavet' clause of the classical neecha bhanga (catalog id neecha-bhanga, rules/yogas.ts classicalNeechaBhanga; the popular variant is not read), counted for a debilitated lagna lord or 10th lord only, which keeps it narrow (handoff decision 2). The same finding cancels that graha's debilitation in the dignity rules (the neecha-bhanga exceptions); here it is also a support. The verse says the native becomes a king and a just ruler; it says nothing of a rise after a hard start. It was read in the Subrahmanya Sastri text and translation on wisdomlib on 2026-11-16, not in the sanskritdocuments e-text or a printed edition; the status stays draft. 11.7% of the ADR 0027 sample.  ${NEECHA_GATE} ${TENTH} ${TIMING}`,
  },
  {
    rule: 'health.yoga.harsha@1',
    family: 'yoga',
    frames: ['lagna'],
    direction: 'supports',
    noteEn:
      'Mantreswara calls it Harsha yoga when the lord of the sixth house stands in one of the difficult houses of the chart, and reads it as strength against illness and rivals. It is counted here only when that planet is not weakened or burnt up by the Sun and has no harmful planet with it. The verse number is not yet found.',
    sources: ['PD 6.NOT LOCATED'],
    interpretation: `${COMMON} Catalog id harsha (Phaladeepika ch. 6: the lord of the 6th in the 6th, 8th or 12th; the catalog cites the chapter only, so the verse is NOT LOCATED and the rule stays draft). Tightened (reason: the finding alone holds in 25% of the ADR 0027 sample of 3,000 charts, and a rule must fire in under 1 chart in 7): the 6th lord must not be combust, not debilitated unless classically cancelled (PD 7.26), must meet its Shadbala minimum (insufficient when strength facts are missing) and must have no natural malefic with it (rules/common.ts maleficTo); editorial; 12.6% of the sample. The dusthana clause of the strength gate is not applied: the verse puts the lord there. Health reads tendencies only.`,
  },
];
