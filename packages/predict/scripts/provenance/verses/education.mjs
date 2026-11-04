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
    verse: '49a',
    lines: '1498-1499',
    verbatim: 'सुतेशे लग्नगे जातो विद्यान् पुत्रसुखान्वितः',
    sa: 'सुतेशे लग्नगे जातो विद्वान् पुत्रसुखान्वितः ।',
    normalisation:
      "daṇḍa added; e-text 'विद्यान्' read as 'विद्वान्'; only the first half, 24.49a, is quoted; 24.49b is never used",
    uncertain: ["'विद्यान्' read as 'विद्वान्' (learned)"],
    en: 'The 5th lord in the lagna: one born so is learned and happy with sons.',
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
  'BPHS 70.3a': {
    src: BPHS,
    chapter: 70,
    verse: '3a',
    lines: '7602-7603',
    verbatim: 'गुरुणा देहपुष्टिञ्च विद्या पुत्रार्थसम्पदः',
    sa: 'गुरुणा देहपुष्टिश्च विद्यापुत्रार्थसम्पदः ।',
    normalisation:
      "daṇḍa added; 'विद्या पुत्रार्थसम्पदः' joined as one compound; 'देहपुष्टिञ्च' read as 'देहपुष्टिश्च' (decision-tables.md section 10.1); only the first half, 70.3a (Jupiter), is quoted: 70.3b is Venus",
    uncertain: [
      "'देहपुष्टिञ्च' read as 'देहपुष्टिश्च' (nourishment of the body); draft-flagged (owner O5)",
      "the verb ('निरीक्षयेत्', consider) comes in 70.4; the chapter is the ashtakavarga-phala chapter, cited only for what each graha signifies",
    ],
    en: 'By Jupiter, nourishment of the body, learning, children, wealth and prosperity.',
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
  'BPHS 24.59': {
    en: 'The 5th lord in the 11th: one born so is learned and liked by people, an author, …',
    omitted: true,
  },
  'BPHS 70.3a': {
    en: 'By Jupiter, … learning, …',
    omitted: true,
  },
  'PD 15.15': {
    en: '… Mercury causes learning, relatives, discernment, the maternal uncle, friends, speech and work.',
    omitted: true,
  },
};
