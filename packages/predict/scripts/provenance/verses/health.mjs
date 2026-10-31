/** Verses cited only by the health rules (decision-tables.md section 13). Merged by ../verses.mjs. */
import { BPHS } from './sources.mjs';

export const VERSES = {
  'BPHS 12.6': {
    src: BPHS,
    chapter: 12,
    verse: '6',
    lines: '804-805',
    verbatim: 'लग्नेशे चरराशिस्थे श्भुग्रहनिरीक्षिते कीर्तिश्रीमान् महाभोगी देहसौख्यसमन्वितः ६',
    sa: 'लग्नेशे चरराशिस्थे शुभग्रहनिरीक्षिते । कीर्तिश्रीमान् महाभोगी देहसौख्यसमन्वितः ॥',
    normalisation: "e-text 'श्भुग्रह' read as 'शुभग्रह'; daṇḍas added",
    uncertain: [],
    en: 'With the lagna lord in a movable sign and aspected by benefic grahas, one is famous, prosperous, a great enjoyer, and endowed with bodily ease.',
  },
  'BPHS 17.13-14': {
    src: BPHS,
    chapter: 17,
    verse: '13b-14a',
    lines: '1027-1029',
    verbatim: 'रोगस्थानगते पापे तदीशे पापसंयुते राहुणा संयुते मन्दे सर्वदा रोगसंयुतः',
    sa: 'रोगस्थानगते पापे तदीशे पापसंयुते । राहुणा संयुते मन्दे सर्वदा रोगसंयुतः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      "'सर्वदा' (always) is read as a strong tendency, not a certainty; the reading softens it",
    ],
    en: 'With a malefic in the house of disease (the 6th), its lord joined with a malefic, and Saturn joined with Rahu, one is always afflicted with illness.',
  },
  'BPHS 48.2': {
    src: BPHS,
    chapter: 48,
    verse: '2a',
    lines: '4642-4643',
    verbatim: 'लग्नेशस्य गशाकाले सत्कीतिर्देहजं सुखम्',
    sa: 'लग्नेशस्य दशाकाले सत्कीर्तिर्देहजं सुखम् ।',
    normalisation: "e-text 'गशाकाले' read as 'दशाकाले'; 'सत्कीतिः' as 'सत्कीर्तिः'",
    uncertain: [
      "'देहजं' (dehaja) is 'of the body' or 'of a son' (48.4a has 'पुत्रजं सुखम्'); the health reading takes 'of the body' (editorial)",
    ],
    en: 'In the period of the lagna lord, good fame and happiness [dehaja: of the body, or of a son; uncertain].',
  },
  'BPHS 70.1': {
    src: BPHS,
    chapter: 70,
    verse: '1',
    lines: '7597-7599',
    verbatim: 'आत्मस्वभावशक्तिश्च पितृचिन्ता रवेः फलम् मनोबुद्धिप्रसादश्च मातृचिन्ता मृगाङ्कतः १',
    sa: 'आत्मस्वभावशक्तिश्च पितृचिन्ता रवेः फलम् । मनोबुद्धिप्रसादश्च मातृचिन्ता मृगाङ्कतः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      "the chapter is the ashtakavarga-phala chapter; it is cited only for what the Sun signifies. 'शक्ति' (strength) is read as bodily vigour (editorial, OQ-DT-15)",
    ],
    en: 'Self, nature, strength and thought of the father are the result of the Sun; mind, intellect, clarity and thought of the mother are from the Moon.',
  },
};

export const SHOWN = {
  'BPHS 12.6': {
    en: 'With the lagna lord in a movable sign and aspected by benefic grahas, … endowed with bodily ease.',
    omitted: true,
  },
  'BPHS 17.13-14': {
    en: 'With a malefic in the sixth house, its lord joined with a malefic, and Saturn joined with Rahu, one is prone to ill health.',
    omitted: true,
  },
  'BPHS 48.2': {
    en: 'In the period of the lagna lord, good fame and happiness [of the body, or of a son: uncertain].',
    omitted: true,
  },
  'BPHS 70.1': {
    en: 'Self, nature and strength are the result of the Sun …',
    omitted: true,
  },
};
