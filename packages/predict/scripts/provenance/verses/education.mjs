/** Verses (and what the Why? panel shows of them) cited by the education rules. Merged by ../verses.mjs. */
import { BPHS } from './sources.mjs';

/** Phaladeepika (Mantreshvara) in the sanskritdocuments.org ITRANS transliteration; cross-check only until the licence is cleared (research-M6a-verses.md section 7). */
const PD = {
  text: 'Phaladeepika',
  url: 'https://sanskritdocuments.org/doc_z_misc_sociology_astrology/phaladIpika.itx',
  commit: null,
  licence:
    'Not a git repository (no commit to pin); the file says "Latest update: August 28, 2021". Header: for personal study and research, "not to be copied or reposted … without permission". No public-domain statement; review status draft (checked 2026-10-31)',
  scheme: 'etext:sanskritdocuments/phaladIpika.itx',
};

const DANDA = 'daṇḍas added; no letters changed';

export const VERSES = {
  'BPHS 3.13': {
    src: BPHS,
    chapter: 3,
    verse: '13',
    lines: '115-116',
    verbatim:
      'देवेज्यो ज्ञानसुखदो भृगुर्वीर्यप्रदायकः ऋषिभिः प्राक्तनैः प्रोक्तश्छायासूनुश्च दुःखदः',
    sa: 'देवेज्यो ज्ञानसुखदो भृगुर्वीर्यप्रदायकः । ऋषिभिः प्राक्तनैः प्रोक्तश्छायासूनुश्च दुःखदः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'Jupiter gives knowledge and happiness, Venus potency; Saturn, the son of Chāyā, is called by the ancient sages the giver of sorrow.',
  },
  'BPHS 3.27': {
    src: BPHS,
    chapter: 3,
    verse: '27',
    lines: '147-149',
    verbatim: 'बृहद्गात्रो गुरुश्चैव पिङ्गलो मूर्द्धजेक्षणे कफप्रकृतिको धीमान् सर्वशास्त्रविशारदः',
    sa: 'बृहद्गात्रो गुरुश्चैव पिङ्गलो मूर्द्धजेक्षणे । कफप्रकृतिको धीमान् सर्वशास्त्रविशारदः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'Jupiter: large-bodied, tawny hair and eyes, of kapha nature, intelligent, expert in all śāstras.',
  },
  'BPHS 11.5': {
    src: BPHS,
    chapter: 11,
    verse: '5',
    lines: '762-763',
    verbatim:
      'वाहनान्यथ बन्धूंश्च मातृसौख्यादिकान्यपि निधि क्षेत्रं गृहं चापि चतुर्थात् परिचिन्तयेत्',
    sa: 'वाहनान्यथ बन्धूंश्च मातृसौख्यादिकान्यपि । निधिं क्षेत्रं गृहं चापि चतुर्थात् परिचिन्तयेत् ॥',
    normalisation: "daṇḍas added; e-text 'निधि' read as 'निधिं'",
    uncertain: ["'निधि' read as 'निधिं' (accusative, like the other objects of the verse)"],
    en: 'Vehicles, relatives, the mother’s happiness and the like, treasure, land and house: let one consider these from the 4th house.',
  },
  'BPHS 11.6': {
    src: BPHS,
    chapter: 11,
    verse: '6',
    lines: '764-766',
    verbatim:
      'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् पुत्रराज्यापभ्रांशादीन् पश्येत् पुत्रालयाद् बुधः',
    sa: 'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् । पुत्रराज्यापभ्रंशादीन् पश्येत् पुत्रालयाद् बुधः ॥',
    normalisation: "daṇḍas added; e-text 'भ्रांश' read as 'भ्रंश'",
    uncertain: [
      "'प्रबन्धकम्' (the working of the intellect) is of uncertain sense",
      "'भ्रांश' read as 'भ्रंश' (loss of kingdom)",
    ],
    en: 'Yantra and mantra, learning, the working of the intellect, sons, loss of kingdom and the like: the wise see from the 5th house.',
  },
  'BPHS 24.37': {
    src: BPHS,
    chapter: 24,
    verse: '37',
    lines: '1469-1470',
    verbatim: 'सुखेशे लग्नगे जातो विद्यागुणविभूषितः भूमिवाहनसंयुक्तो मातुः सुखसमन्वितः',
    sa: 'सुखेशे लग्नगे जातो विद्यागुणविभूषितः । भूमिवाहनसंयुक्तो मातुः सुखसमन्वितः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 4th lord in the lagna: one born so is adorned with learning and virtues, has land and vehicles, and the happiness of a mother.',
  },
  'BPHS 24.40': {
    src: BPHS,
    chapter: 24,
    verse: '40',
    lines: '1476-1478',
    verbatim:
      'सुखेशे सुखभावस्थे मन्त्री सर्वधनान्वितः चतुरः शीलवान् मानी ज्ञानवान् स्त्रीप्रियः सुखी',
    sa: 'सुखेशे सुखभावस्थे मन्त्री सर्वधनान्वितः । चतुरः शीलवान् मानी ज्ञानवान् स्त्रीप्रियः सुखी ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 4th lord in the 4th: a minister, with every kind of wealth, clever, well-conducted, honoured, knowledgeable, dear to women, happy.',
  },
  'BPHS 24.43': {
    src: BPHS,
    chapter: 24,
    verse: '43',
    lines: '1485-1486',
    verbatim: 'सुखेशे सप्तमे जातो बहुविद्यासमन्वितः पित्रार्जितधनत्यागी सभायां मूकवद् भवेत्',
    sa: 'सुखेशे सप्तमे जातो बहुविद्यासमन्वितः । पित्रार्जितधनत्यागी सभायां मूकवद् भवेत् ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 4th lord in the 7th: one born so has much learning; he gives up the wealth earned by his father and is as if mute in assemblies.',
  },
  'BPHS 24.49': {
    src: BPHS,
    chapter: 24,
    verse: '49',
    lines: '1498-1499',
    verbatim: 'सुतेशे लग्नगे जातो विद्यान् पुत्रसुखान्वितः कदर्यो वक्रचित्तश्च परद्रव्यापहारकः',
    sa: 'सुतेशे लग्नगे जातो विद्वान् पुत्रसुखान्वितः । कदर्यो वक्रचित्तश्च परद्रव्यापहारकः ॥',
    normalisation: "daṇḍas added; e-text 'विद्यान्' read as 'विद्वान्'",
    uncertain: ["'विद्यान्' read as 'विद्वान्' (learned)"],
    en: 'The 5th lord in the lagna: one born so is learned and happy with sons; miserly, crooked in mind, and takes the property of others.',
  },
  'BPHS 24.52': {
    src: BPHS,
    chapter: 24,
    verse: '52',
    lines: '1504-1506',
    verbatim:
      'सुतेशे सुखभावस्थे सुखी मातृसुखान्वितः लक्ष्मीयुक्तः सुबुद्धिश्च राज्ञोऽमात्योऽथवा गुरुः',
    sa: 'सुतेशे सुखभावस्थे सुखी मातृसुखान्वितः । लक्ष्मीयुक्तः सुबुद्धिश्च राज्ञोऽमात्योऽथवा गुरुः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 5th lord in the 4th: happy, with the happiness of a mother, prosperous, of good intellect, a king’s minister or a teacher.',
  },
  'BPHS 24.57': {
    src: BPHS,
    chapter: 24,
    verse: '57',
    lines: '1517-1519',
    verbatim: 'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः',
    sa: 'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् । स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 5th lord in the 9th: the son becomes a king or like one; or he himself is an author, famous, the lamp of the family.',
  },
  'BPHS 24.59': {
    src: BPHS,
    chapter: 24,
    verse: '59',
    lines: '1522-1524',
    verbatim: 'सुतेशे लाभगे जातो विद्यावान् जनवल्लभः ग्रन्थकर्ता महादक्षो बहुपुत्रधनान्वितः',
    sa: 'सुतेशे लाभगे जातो विद्यावान् जनवल्लभः । ग्रन्थकर्ता महादक्षो बहुपुत्रधनान्वितः ॥',
    normalisation: DANDA,
    uncertain: [],
    en: 'The 5th lord in the 11th: one born so is learned and liked by people, an author, very skilful, with many sons and wealth.',
  },
  'BPHS 24.113': {
    src: BPHS,
    chapter: 24,
    verse: '113',
    lines: '1647-1648',
    verbatim: 'कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः सर्वदा हृर्षसंयुक्तो धनवान् पुत्रवानपि',
    sa: 'कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः । सर्वदा हर्षसंयुक्तो धनवान् पुत्रवानपि ॥',
    normalisation: "daṇḍas added; e-text 'हृर्ष' read as 'हर्ष'",
    uncertain: [],
    en: 'The 10th lord in the 5th: one born so is endowed with all learning, always joyful, wealthy, and has sons.',
  },
  'BPHS 48.4': {
    src: BPHS,
    chapter: 48,
    verse: '4a',
    lines: '4647',
    verbatim: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम्',
    sa: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम् ।',
    normalisation:
      "daṇḍa added; only the first half, 48.4a, is quoted: 48.4b is another house's period",
    uncertain: [],
    en: 'In the ripening of the 5th lord: the gaining of learning and happiness from children.',
  },
  'PD 15.15': {
    src: PD,
    chapter: 15,
    verse: '15',
    lines: '1422-1425',
    verbatim:
      'sUryAdAtmapitR^iprabhAvanivijAM shaktiM shriyaM chintayet chetobuddhinR^ipaprasAdajananIsampatkarashchandramAH satvaM rogaguNAnujAvaniripuj~nAtIndharAsUnunA vidyAbandhuvivekamAtulasuhR^idvAkkarmakR^idbodhanaH',
    sa: 'सूर्यादात्मपितृप्रभावनिविजां शक्तिं श्रियं चिन्तयेत् । चेतोबुद्धिनृपप्रसादजननीसम्पत्करश्चन्द्रमाः । सत्त्वं रोगगुणानुजावनिरिपुज्ञातीन्धरासूनुना । विद्याबन्धुविवेकमातुलसुहृद्वाक्कर्मकृद्बोधनः ॥',
    normalisation:
      'Our own typesetting of the ITRANS text, line by line (lines 1422-1425 of the .itx; the XML has 1397-1400), the lines joined with a space',
    uncertain: [
      "'nivijAM' kept as transmitted (sense unclear)",
      "'satvaM' read as 'सत्त्वं'",
      'the e-text is an unproofed transliteration; review status draft until checked against a printed public-domain edition',
    ],
    en: 'From the Sun consider the self, father, influence, strength and prosperity; the Moon gives mind, intellect, royal favour, mother and wealth; from Mars, courage, qualities, younger siblings, land, enemies and kin; Mercury causes learning, relatives, discernment, the maternal uncle, friends, speech and work.',
  },
};

export const SHOWN = {
  'BPHS 3.13': {
    en: 'Jupiter gives knowledge and happiness, Venus potency; …',
    omitted: true,
  },
  'BPHS 3.27': {
    en: 'Jupiter: … intelligent, expert in all śāstras.',
    omitted: true,
  },
  'BPHS 11.6': {
    en: 'Yantra and mantra, learning, the working of the intellect, sons … and the like: the wise see from the 5th house.',
    omitted: true,
  },
  'BPHS 24.37': {
    en: 'The 4th lord in the lagna: one born so is adorned with learning and virtues, …',
    omitted: true,
  },
  'BPHS 24.40': {
    en: 'The 4th lord in the 4th: a minister, … clever, well-conducted, honoured, knowledgeable, …',
    omitted: true,
  },
  'BPHS 24.43': {
    en: 'The 4th lord in the 7th: one born so has much learning; …',
    omitted: true,
  },
  'BPHS 24.49': {
    en: 'The 5th lord in the lagna: one born so is learned …',
    omitted: true,
  },
  'BPHS 24.57': {
    en: 'The 5th lord in the 9th: … he himself is an author, famous, …',
    omitted: true,
  },
  'BPHS 24.59': {
    en: 'The 5th lord in the 11th: one born so is learned and liked by people, an author, …',
    omitted: true,
  },
  'BPHS 24.113': {
    en: 'The 10th lord in the 5th: one born so is endowed with all learning, …',
    omitted: true,
  },
  'PD 15.15': {
    en: '… Mercury causes learning, relatives, discernment, the maternal uncle, friends, speech and work.',
    omitted: true,
  },
};
