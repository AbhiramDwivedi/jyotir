/**
 * The yoga definitions: names, the exact condition implemented, the source and
 * the tradition label. docs/handoff/M6c-yogas.md lists the same, with the
 * choices made where texts differ.
 *
 * Locators: BPHS refs use the e-text numbering of docs/spec (sanskrit/raw_etexts
 * jyotiSham/parashara_hora_shastra.md).
 * 34.11-13, 34.15, 34.17 and 41.16 were checked against that research.
 * BPHS ch. 37, 38 and 75 (Santhanam numbering) and Phaladipika ch. 6 and 7.26
 * (Subrahmanya Sastri) were checked against the web translations cited beside
 * each constant. Locators still marked locatorChecked: false are unconfirmed.
 */
import { NABHASA_DEFINITIONS } from './nabhasa.js';
import { DARIDRA_DEFINITIONS, PRAVRAJYA_DEFINITIONS } from './pravrajya-daridra.js';
import { RAJA_EXTENDED_DEFINITIONS } from './raja-extended.js';
import type { YogaDefinition, YogaId, YogaSource } from './types.js';

const src = (text: YogaSource['text'], locator: string, locatorChecked = false): YogaSource => ({
  text,
  locator,
  locatorChecked,
  reviewStatus: 'draft',
});

// Checked: https://enjoylearningsanskrit.com/scriptures/parashara/chapter-75 (v. 1-2)
const BPHS_75 = src('BPHS', 'ch. 75 (pañca-mahāpuruṣa yogas)', true);
// Checked: https://enjoylearningsanskrit.com/scriptures/parashara/chapter-37 (v. 7-10)
const BPHS_37 = src('BPHS', 'ch. 37 (candra yogas)', true);
// A kemadruma cancellation is not confirmed in ch. 37, so this stays unchecked.
const BPHS_37_KEMADRUMA_CANCEL = src('BPHS', 'ch. 37 (candra yogas)');
/** The `via` reasons of a kemadruma finding, one per formation route (BPHS 37.11); rules read them back. */
export const KEMADRUMA_VIA = {
  moon: 'no planet 2nd or 12th from the Moon or with it',
  lagna: 'no planet but the Moon in a kendra from the lagna',
} as const;
// Checked: https://enjoylearningsanskrit.com/scriptures/parashara/chapter-38 (v. 1)
const BPHS_38 = src('BPHS', 'ch. 38 (sūrya yogas)', true);
const BPHS_34_11_12 = src('BPHS', '34.11-12', true);
const BPHS_34_13 = src('BPHS', '34.13', true);
const BPHS_34_17 = src('BPHS', '34.17', true);
const BPHS_41_16 = src('BPHS', '41.16', true);
// Checked: https://www.wisdomlib.org/hinduism/book/phaladeepika-by-mantreswara-text-and-translation/d/doc1621578.html
const PD_6 = src('Phaladipika', 'ch. 6', true);
// Checked: https://www.wisdomlib.org/hinduism/book/phaladeepika-by-mantreswara-text-and-translation/d/doc1621579.html
const PD_7_26 = src('Phaladipika', '7.26', true);

/** The five Mahapurusha grahas, their yoga ids and names. */
export const MAHAPURUSHA = [
  { graha: 'Mars', id: 'ruchaka', name: 'Ruchaka', sanskrit: 'रुचक योग' },
  { graha: 'Mercury', id: 'bhadra', name: 'Bhadra', sanskrit: 'भद्र योग' },
  { graha: 'Jupiter', id: 'hamsa', name: 'Hamsa', sanskrit: 'हंस योग' },
  { graha: 'Venus', id: 'malavya', name: 'Malavya', sanskrit: 'मालव्य योग' },
  { graha: 'Saturn', id: 'shasha', name: 'Shasha', sanskrit: 'शश योग' },
] as const;

const MAHAPURUSHA_MEANING: Readonly<Record<(typeof MAHAPURUSHA)[number]['id'], string>> = {
  ruchaka: 'The texts read Mars strong in an angle as courage, energy and the drive to lead.',
  bhadra: 'The texts read Mercury strong in an angle as a quick mind and skill with words.',
  hamsa: 'The texts read Jupiter strong in an angle as wisdom, good conduct and respect.',
  malavya: 'The texts read Venus strong in an angle as comfort, refinement and a pleasant life.',
  shasha: 'The texts read Saturn strong in an angle as persistence and authority over others.',
};

const mahapurushaDefs = (): YogaDefinition[] =>
  MAHAPURUSHA.flatMap((m): YogaDefinition[] => [
    {
      id: m.id,
      group: 'pancha-mahapurusha',
      name: `${m.name} yoga`,
      sanskrit: m.sanskrit,
      frame: 'lagna',
      condition: `${m.graha} in its own or exaltation sign in a kendra (1, 4, 7, 10) from the lagna.`,
      meaning: MAHAPURUSHA_MEANING[m.id],
      source: BPHS_75,
      tradition: 'classical',
      needsLagna: true,
    },
    {
      id: `${m.id}-from-moon`,
      group: 'pancha-mahapurusha',
      name: `${m.name} yoga from the Moon`,
      sanskrit: m.sanskrit,
      frame: 'moon',
      condition: `${m.graha} in its own or exaltation sign in a kendra (1, 4, 7, 10) from the Moon's sign.`,
      meaning: `${MAHAPURUSHA_MEANING[m.id]} Counting from the Moon is a popular extension, not the verse's own.`,
      source: BPHS_75,
      tradition: 'popular',
      needsLagna: false,
    },
  ]);

const OTHER_DEFS: readonly YogaDefinition[] = [
  {
    id: 'gajakesari',
    group: 'gajakesari',
    name: 'Gajakesari yoga',
    sanskrit: 'गजकेसरी योग',
    frame: 'moon',
    condition:
      "Only the simple form is detected: Jupiter in a kendra (1, 4, 7, 10) from the Moon's sign, counted whole-sign. The stricter forms (counting from the lagna, a benefic aspect, no debilitation, combustion or enemy sign) are not checked.",
    meaning:
      'In its simple form, the texts read Jupiter in an angle from the Moon as standing, good name and resourcefulness.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'sunapha',
    group: 'chandra',
    name: 'Sunapha yoga',
    sanskrit: 'सुनफा योग',
    frame: 'moon',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd from the Moon and none in the 12th from it.',
    meaning:
      'The texts read a planet in the 2nd from the Moon as self-earned means and a good name.',
    source: BPHS_37,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'anapha',
    group: 'chandra',
    name: 'Anapha yoga',
    sanskrit: 'अनफा योग',
    frame: 'moon',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 12th from the Moon and none in the 2nd from it.',
    meaning: 'The texts read a planet in the 12th from the Moon as good health, poise and comfort.',
    source: BPHS_37,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'durudhara',
    group: 'chandra',
    name: 'Durudhara yoga',
    sanskrit: 'दुरुधरा योग',
    frame: 'moon',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd from the Moon and one or more in the 12th from it.',
    meaning: 'The texts read planets on both sides of the Moon as wealth, generosity and comforts.',
    source: BPHS_37,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'kemadruma',
    group: 'chandra',
    name: 'Kemadruma yoga',
    sanskrit: 'केमद्रुम योग',
    frame: 'moon',
    condition:
      "Either (1) none of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd or the 12th from the Moon, and none of them in the Moon's own sign (the Sun, Rahu and Ketu do not count in any of the three places), or (2) none of the Sun, Mars, Mercury, Jupiter, Venus, Saturn in a kendra (1, 4, 7, 10) from the lagna (only the Moon is excepted; Rahu and Ketu do not count; this needs the lagna). BPHS 37.11 gives both. The texts differ on whether a graha with the Moon prevents Kemadruma by the first route; this reading says it does.",
    meaning:
      'The texts read an unsupported Moon as a tendency to feel alone or to struggle for means.',
    source: BPHS_37,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'kemadruma-cancelled',
    group: 'chandra',
    name: 'Kemadruma cancelled',
    sanskrit: 'केमद्रुम भङ्ग',
    frame: 'moon',
    condition:
      'Kemadruma holds and one or more of Mars, Mercury, Jupiter, Venus, Saturn is in a kendra (1, 4, 7, 10) from the Moon.',
    meaning:
      'In common practice a planet in an angle from the Moon is read as removing the Kemadruma difficulty.',
    source: BPHS_37_KEMADRUMA_CANCEL,
    tradition: 'popular',
    needsLagna: false,
  },
  {
    id: 'vesi',
    group: 'surya',
    name: 'Vesi yoga',
    sanskrit: 'वेसि योग',
    frame: 'sun',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd from the Sun and none in the 12th from it.',
    meaning: 'The texts read a planet in the 2nd from the Sun as steadiness and a truthful nature.',
    source: BPHS_38,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'vasi',
    group: 'surya',
    name: 'Vasi yoga',
    sanskrit: 'वासि योग',
    frame: 'sun',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 12th from the Sun and none in the 2nd from it.',
    meaning:
      'The texts read a planet in the 12th from the Sun as skill, charity and a good reputation.',
    source: BPHS_38,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'ubhayachari',
    group: 'surya',
    name: 'Ubhayachari yoga',
    sanskrit: 'उभयचरी योग',
    frame: 'sun',
    condition:
      'One or more of Mars, Mercury, Jupiter, Venus, Saturn in the 2nd from the Sun and one or more in the 12th from it.',
    meaning:
      'The texts read planets on both sides of the Sun as eloquence, balance and prosperity.',
    source: BPHS_38,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'raja-yoga',
    group: 'raja',
    name: 'Raja yoga (kendra and trikona lords)',
    sanskrit: 'राजयोग',
    frame: 'lagna',
    condition:
      'Two different grahas, one owning a kendra (1, 4, 7, 10) and the other a trikona (1, 5, 9) from the lagna, in the same sign, in mutual graha drishti, or each in a sign of the other; not when either also owns the 6th, 8th or 12th (BPHS 34.15). The lagna is both a kendra and a trikona, so the lagna lord paired with any other kendra or trikona lord (for example the 7th lord) counts; two non-lagna kendra lords alone do not.',
    meaning:
      'The texts read the lords of angles and trines joining as rise in status and recognition.',
    source: BPHS_34_11_12,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'yogakaraka',
    group: 'raja',
    name: 'Yogakaraka planet',
    sanskrit: 'योगकारक',
    frame: 'lagna',
    condition:
      'One graha owns both a kendra (4, 7, 10) and a trikona (5, 9) from the lagna; 34.13 calls it especially so when it sits in a kendra or trikona (noted, not required).',
    meaning:
      'The texts read a planet ruling both an angle and a trine as a source of success in its periods.',
    source: BPHS_34_13,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'node-yogakaraka',
    group: 'raja',
    name: 'Rahu or Ketu as yogakaraka',
    sanskrit: 'तमोग्रह योगकारक',
    frame: 'lagna',
    condition:
      'Rahu or Ketu in a kendra from the lagna joined with or aspected by a trikona lord, or in a trikona joined with or aspected by a kendra lord.',
    meaning:
      'The texts read a node in an angle or trine linked to the lord of the other kind as able to give success.',
    source: BPHS_34_17,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'dhana-yoga',
    group: 'dhana',
    name: 'Dhana yoga',
    sanskrit: 'धनयोग',
    frame: 'lagna',
    condition:
      'The lord of the 2nd or 11th from the lagna in the same sign as the lord of the 5th or 9th, where the two lords are different grahas. A single graha that owns both a 2nd/11th and a 5th/9th house is not reported, because the verse describes two lords meeting and one graha cannot join itself.',
    meaning:
      'The texts read the wealth lords joining the 5th or 9th lord as a support for earning and savings.',
    source: BPHS_41_16,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'dhana-yoga-extended',
    group: 'dhana',
    name: 'Dhana yoga (wider associations)',
    sanskrit: 'धनयोग',
    frame: 'lagna',
    condition:
      'The lord of the 2nd or 11th associated with the lord of the 1st, 5th or 9th (a different graha) by mutual graha drishti or sign exchange, or in the same sign as the lagna lord.',
    meaning:
      'In common practice wider links between the wealth lords and the trine lords are read as support for wealth.',
    source: BPHS_41_16,
    tradition: 'popular',
    needsLagna: true,
  },
  {
    id: 'maha-parivartana',
    group: 'parivartana',
    name: 'Maha parivartana yoga',
    sanskrit: 'महापरिवर्तन योग',
    frame: 'lagna',
    condition:
      'Two grahas each in a sign of the other, the two signs being houses from the lagna among 1, 2, 4, 5, 7, 9, 10, 11.',
    meaning: 'Phaladipika reads an exchange between good houses as wealth, honour and comfort.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'khala-parivartana',
    group: 'parivartana',
    name: 'Khala parivartana yoga',
    sanskrit: 'खल योग',
    frame: 'lagna',
    condition:
      'Two grahas each in a sign of the other, one of the two signs being the 3rd house from the lagna and neither the 6th, 8th or 12th.',
    meaning:
      'Phaladipika reads an exchange involving the 3rd house as fortune that rises and falls.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'dainya-parivartana',
    group: 'parivartana',
    name: 'Dainya parivartana yoga',
    sanskrit: 'दैन्य योग',
    frame: 'lagna',
    condition:
      'Two grahas each in a sign of the other, one of the two signs being the 6th, 8th or 12th house from the lagna.',
    meaning:
      'Phaladipika reads an exchange involving a difficult house as a tendency to setbacks and effort.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'harsha',
    group: 'viparita-raja',
    name: 'Harsha yoga',
    sanskrit: 'हर्ष योग',
    frame: 'lagna',
    condition: 'The lord of the 6th from the lagna in the 6th, 8th or 12th house.',
    meaning:
      'The texts read the 6th lord in a difficult house as strength against rivals and good health.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'sarala',
    group: 'viparita-raja',
    name: 'Sarala yoga',
    sanskrit: 'सरल योग',
    frame: 'lagna',
    condition: 'The lord of the 8th from the lagna in the 6th, 8th or 12th house.',
    meaning: 'The texts read the 8th lord in a difficult house as resilience and fearlessness.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'vimala',
    group: 'viparita-raja',
    name: 'Vimala yoga',
    sanskrit: 'विमल योग',
    frame: 'lagna',
    condition: 'The lord of the 12th from the lagna in the 6th, 8th or 12th house.',
    meaning:
      'The texts read the 12th lord in a difficult house as thrift, independence and good conduct.',
    source: PD_6,
    tradition: 'classical',
    needsLagna: true,
  },
  {
    id: 'neecha-bhanga',
    group: 'neecha-bhanga',
    name: 'Neecha bhanga (cancelled debilitation)',
    sanskrit: 'नीचभङ्ग',
    frame: 'lagna',
    condition:
      'A graha in its debilitation sign, and the lord of that sign or the lord of its exaltation sign in a kendra from the lagna or from the Moon (the Moon is not counted from itself).',
    meaning:
      'Phaladipika 7.26 reads a native whose debilitated planet is so cancelled as a king and a just ruler.',
    source: PD_7_26,
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'neecha-bhanga-popular',
    group: 'neecha-bhanga',
    name: 'Neecha bhanga (popular conditions)',
    sanskrit: 'नीचभङ्ग',
    frame: 'lagna',
    condition:
      'A graha in its debilitation sign, and the graha exalted in that sign in a kendra from the lagna or the Moon (the Moon is not counted from itself), or the lord of that sign joined with or aspecting it.',
    meaning: 'In common practice these links are also read as easing a debilitated planet.',
    source: PD_7_26,
    tradition: 'popular',
    needsLagna: false,
  },
];

/**
 * BPHS group C yogas that hold in a large share of charts (ADR 0027). They stay in the
 * catalog with their own verse, and a report lists them after the others.
 */
const COMMON_COMBINATIONS: ReadonlySet<YogaId> = new Set<YogaId>([
  // Raja yogas of BPHS 39.30-31, 39.33-34 and 39.41.
  'raja-debilitated-upachaya',
  'raja-5th-9th-lords',
  'raja-moon-venus',
  // Daridra yogas of BPHS 42.8 and 42.9.
  'daridra-malefic-lagna',
  'daridra-trika-lords',
  // The sankhya nabhasa yogas (BPHS 35.16-17): one of them holds whenever no dala or akriti does.
  'gola',
  'yuga',
  'shoola',
  'kedara',
  'pasha',
  'damini',
  'vallaki',
]);

/** The group C modules (ADR 0024-0026), after the M6c yogas so their order is unchanged. */
const GROUP_C_DEFS: readonly YogaDefinition[] = [
  ...RAJA_EXTENDED_DEFINITIONS,
  ...NABHASA_DEFINITIONS,
  ...PRAVRAJYA_DEFINITIONS,
  ...DARIDRA_DEFINITIONS,
].map((d) => (COMMON_COMBINATIONS.has(d.id) ? { ...d, common: true } : d));

export const YOGA_DEFINITIONS: readonly YogaDefinition[] = [
  ...mahapurushaDefs(),
  ...OTHER_DEFS,
  ...GROUP_C_DEFS,
];

const BY_ID = new Map(YOGA_DEFINITIONS.map((d) => [d.id, d]));

export function yogaDefinition(id: YogaId): YogaDefinition {
  const d = BY_ID.get(id);
  if (!d) throw new Error(`no yoga definition ${id}`);
  return d;
}
