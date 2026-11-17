/** Verses (and what the Why? panel shows of them) cited by several domains, or by none directly. Merged by ./index.mjs. */
import { PD } from './career.mjs';
import { BJ, BPHS } from './sources.mjs';

export const VERSES = {
  'BPHS 3.11': {
    src: BPHS,
    chapter: 3,
    verse: '11',
    lines: '111-112',
    verbatim:
      'तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः क्रूराः शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ११',
    sa: 'तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः । क्रूराः शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: ["'शेषग्रहा' (visarga dropped before s-) kept as in the e-text"],
    en: 'Among them the Sun, Saturn, Mars (the son of the earth), the waning Moon, Rahu and Ketu are cruel; the remaining grahas are gentle; Mercury joined with a cruel one is cruel.',
  },
  'BPHS 11.2': {
    src: BPHS,
    chapter: 11,
    verse: '2',
    lines: '753-755',
    verbatim: 'देहं रूपं च ज्ञानं च वर्णं चैव बलाबलम् सुखं दुःखं स्वभावञ्च लग्नभावान्निरीक्षयेत् २',
    sa: 'देहं रूपं च ज्ञानं च वर्णं चैव बलाबलम् । सुखं दुःखं स्वभावञ्च लग्नभावान्निरीक्षयेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'Body, appearance, knowledge, complexion, strength and weakness, happiness, sorrow and one’s nature: let one examine these from the lagna.',
  },
  'BPHS 11.6': {
    src: BPHS,
    chapter: 11,
    verse: '6',
    lines: '764-766',
    verbatim:
      'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् पुत्रराज्यापभ्रांशादीन् पश्येत् पुत्रालयाद् बुधः ६',
    sa: 'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् । पुत्रराज्यापभ्रंशादीन् पश्येत् पुत्रालयाद् बुधः ॥',
    normalisation: "e-text 'भ्रांश' read as 'भ्रंश'; daṇḍas added",
    uncertain: [
      "'भ्रंश' (loss of kingdom): the e-text reading 'भ्रांश' is emended",
      "'प्रबन्धकम्' (the working of the intellect): sense uncertain",
    ],
    en: 'Yantra and mantra, learning, the working of the intellect, sons, loss of kingdom and the like: the wise see from the 5th house.',
  },
  'BPHS 11.8': {
    src: BPHS,
    chapter: 11,
    verse: '8',
    lines: '769-770',
    verbatim: 'जायामध्वप्रयाणं च वाणिज्यं नष्टवीक्षणम् मरणं च स्वदेहस्य जायाभावान्निरीक्षयेत् ८',
    sa: 'जायामध्वप्रयाणं च वाणिज्यं नष्टवीक्षणम् । मरणं च स्वदेहस्य जायाभावान्निरीक्षयेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'Wife, journeys, trade, the finding of lost things, and the death of one’s own body: let one examine these from the house of the wife.',
  },
  'BPHS 11.16': {
    src: BPHS,
    chapter: 11,
    verse: '16',
    lines: '787-789',
    verbatim:
      'भावं न वीक्षते सम्यक् सुप्तो वृद्धोमृतोऽथवा पीडितो वाऽस्य भावस्य फलं नष्टं वदेद् ध्रुवम् १६',
    sa: 'भावं न वीक्षते सम्यक् सुप्तो वृद्धो मृतोऽथवा । पीडितो वाऽस्य भावस्य फलं नष्टं वदेद् ध्रुवम् ॥',
    normalisation: "e-text 'वृद्धोमृतोऽथवा' divided as 'वृद्धो मृतोऽथवा'",
    uncertain: ["'सुप्तो वृद्धो मृतः' are avastha names, not used by any rule"],
    en: '— or does not aspect the house properly, or is asleep, old or "dead" [avasthas], or afflicted: declare surely that the results of that house are lost.',
  },
  'BPHS 12.11': {
    src: BPHS,
    chapter: 12,
    verse: '11a',
    lines: '816',
    verbatim: 'एवमेव फलं वाच्यं चन्द्रादपि सदा बुधैः अथ',
    sa: 'एवमेव फलं वाच्यं चन्द्रादपि सदा बुधैः ।',
    normalisation: "daṇḍa added; the following 'अथ' opens 12.11b and is not quoted",
    uncertain: [],
    en: 'In the same way the wise should always declare results from the Moon too.',
  },
  'BPHS 24.57': {
    src: BPHS,
    chapter: 24,
    verse: '57',
    lines: '1517-1519',
    verbatim:
      'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः ५७',
    sa: 'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् । स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'With the 5th lord in the 9th, the son becomes a king or like one; or he himself is an author, famous, the lamp of the family.',
  },
  'BPHS 24.113': {
    src: BPHS,
    chapter: 24,
    verse: '113',
    lines: '1647-1648',
    verbatim: 'कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः सर्वदा हृर्षसंयुक्तो धनवान् पुत्रवानपि ११३',
    sa: 'कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः । सर्वदा हर्षसंयुक्तो धनवान् पुत्रवानपि ॥',
    normalisation: "e-text 'हृर्ष' read as 'हर्ष'; daṇḍas added",
    uncertain: [],
    en: 'The lord of the 10th in the 5th: endowed with all learning, always joyful, wealthy, with sons too.',
    retrieved: '2026-10-31',
  },
  'BPHS 32.34': {
    src: BPHS,
    chapter: 32,
    verse: '34',
    lines: '2403-2404',
    verbatim:
      'सूर्यो गुरुः कुजः सोमो गुरुर्भौभः सितः शनिः गुरुश्चन्द्रसुतो जीवो मन्दश्च भवकारकाः ३४',
    sa: 'सूर्यो गुरुः कुजः सोमो गुरुर्भौमः सितः शनिः । गुरुश्चन्द्रसुतो जीवो मन्दश्च भावकारकाः ॥',
    normalisation: "e-text 'भौभः' read as 'भौमः'; 'भवकारकाः' as 'भावकारकाः'",
    uncertain: [
      "'भवकारकाः' / 'भावकारकाः': the metre allows either; the sense (house karakas) needs bhava",
    ],
    en: 'The Sun, Jupiter, Mars, the Moon, Jupiter, Mars, Venus, Saturn, Jupiter, Mercury, Jupiter and Saturn are the karakas of the houses [1 to 12].',
  },
  'BPHS 48.4': {
    src: BPHS,
    chapter: 48,
    verse: '4a',
    lines: '4647',
    verbatim: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम्',
    sa: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम् ।',
    normalisation:
      "daṇḍa added; only the first half, 48.4a, is quoted: 48.4b is the 6th lord's period and is never used",
    uncertain: [],
    en: 'In the ripening [period] of the 5th lord, gain of learning and happiness from children.',
  },
  'BJ 1.14': {
    src: BJ,
    chapter: 1,
    verse: '14a',
    lines: '183',
    verbatim:
      'BJ_01.14a/.varga.uttamāś.cara.gṛha.ādiṣu.pūrva.madhya.paryantataḥ.śubha.phalā.nava.bhāga.saṃjñāḥ/',
    sa: 'vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ /',
    normalisation:
      "GRETIL IAST; '.' separators resolved by sandhi; 'varga.uttamāś' joined as 'vargottamāś'",
    uncertain: [],
    en: 'The navamshas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results.',
  },
  'BJ 2.5': {
    src: BJ,
    chapter: 2,
    verse: '5b',
    lines: '233',
    verbatim:
      'BJ_02.05b/.prāg.ādyā.ravi.śukra.lohita.tamaḥ.saura.indu.vit.sūrayaḥ.kṣīṇa.indv.arka.mahī.suta.arka.tanayāḥ.pāpā.budhas.tair.yutaḥ//(śā.vi.)',
    sa: 'prāg-ādyā ravi-śukra-lohita-tamaḥ-saurendu-vit-sūrayaḥ kṣīṇendv-arka-mahīsutārka-tanayāḥ pāpā budhas tair yutaḥ //',
    normalisation: "GRETIL IAST; '.' separators resolved by sandhi; metre tag '(śā.vi.)' omitted",
    uncertain: [],
    en: 'The lords of the directions from the east onwards are the Sun, Venus, Mars, Rahu, Saturn, the Moon, Mercury and Jupiter. The waning Moon, the Sun, Mars and Saturn are malefic, and Mercury joined with them.',
  },
  'BJ 20.10': {
    src: BJ,
    chapter: 20,
    verse: '10',
    lines: '1318-1320',
    verbatim:
      'BJ_20.10a/.suhṛd.ari.parakīya.sva.ṛkṣa.tuṅga.sthitānāṃ.phalam.anuparicintyaṃ.lagna.deha.ādi.bhāvaiḥ/ BJ_20.10b/.samupacaya.vipattī.saumya.pāpeṣu.satyaḥ.kathayati.viparītaṃ.riḥpha.ṣaṣṭha.aṣṭa.bheṣu//(mālinī)',
    sa: 'suhṛd-ari-parakīya-sva-ṛkṣa-tuṅga-sthitānāṃ phalam anuparicintyaṃ lagna-deha-ādi-bhāvaiḥ / samupacaya-vipattī saumya-pāpeṣu satyaḥ kathayati viparītaṃ riḥpha-ṣaṣṭha-aṣṭa-bheṣu //',
    normalisation: "GRETIL IAST; '.' separators shown as spaces or hyphens; metre tag omitted",
    uncertain: [],
    en: 'The results of grahas in friendly, enemy, neutral (another’s), own or exaltation signs are to be considered through the houses beginning with the lagna (the body). Satya says: increase with benefics and ruin with malefics, and the reverse in the 12th, 6th and 8th.',
  },
  'BJ 20.11': {
    src: BJ,
    chapter: 20,
    verse: '11',
    lines: '1322-1324',
    verbatim:
      'BJ_20.11a/.ucca.tri.koṇa.sva.suhṛc.chatru.nīca.gṛha.arkagaiḥ/ BJ_20.11b/.śubhaṃ.sampūrṇa.pāda.ūna.dala.pāda.alpa.niṣphalam//(anuṣṭubh)E20',
    sa: 'ucca-trikoṇa-sva-suhṛc-chatru-nīca-gṛhārkagaiḥ / śubhaṃ sampūrṇa-pādona-dala-pāda-alpa-niṣphalam //',
    normalisation:
      "GRETIL IAST; '.' separators resolved by sandhi; metre tag and chapter end mark 'E20' omitted",
    uncertain: [
      "seven positions but six grades: 'nīca-gṛha' and 'arkaga' (with the Sun, i.e. combust) are read as both 'fruitless'",
    ],
    en: 'With grahas in exaltation, moolatrikona, own sign, a friend’s sign, an enemy’s sign, the sign of debilitation, or gone to the Sun, the good is respectively complete, three-quarters, half, a quarter, little, and fruitless.',
  },
  // Neecha bhanga (docs/handoff/yogas-in-readings.md, unit U1). NOT checked against the e-text:
  // the sanskritdocuments.org .itx returned a Cloudflare challenge on 2026-11-16, so there are no
  // line numbers and no `verbatim`; the reading is the commonly cited one (as for the yogas
  // section, docs/handoff/M6c-yogas.md). The locator is unchecked and the rules stay draft.
  'PD 7.26': {
    src: PD,
    chapter: 7,
    verse: '26',
    sa: 'नीचस्थितो जन्मनि यो ग्रहः स्यात् तद्राशिनाथोऽपि तदुच्चनाथः । स चन्द्रलग्नाद्यदि केन्द्रवर्ती राजा भवेद्धार्मिकचक्रवर्ती ॥',
    normalisation:
      'Not read from the e-text (the .itx could not be fetched on 2026-11-16): the commonly cited reading, in Devanagari, pāda marks added',
    uncertain: [
      'the verse number 7.26 and the reading are not checked against the e-text or a printed edition; the locator is unchecked',
      "'तद्राशिनाथोऽपि तदुच्चनाथः' is read as 'the lord of that sign or the lord of its exaltation sign' (either one suffices), as the yogas section reads it",
    ],
    en: 'If a graha at birth is in its debilitation sign, and the lord of that sign or the lord of its exaltation sign is in a kendra from the Moon or the lagna, one becomes a king, righteous, a sovereign.',
    retrieved: '2026-11-16',
  },
};

export const SHOWN = {
  'PD 7.26': {
    en: 'A graha in its debilitation sign, with the lord of that sign or of its exaltation sign in a kendra from the Moon or the lagna: [the debilitation is cancelled].',
    omitted: true,
  },
};
