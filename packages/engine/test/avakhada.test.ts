/**
 * V3 TRADITIONAL FIDELITY: the Avakhada / koota attribute tables (ported from match.py) against
 * the Muhurta Chintamani verses that define them (e-text sanskrit/raw_etexts @1ee0342b,
 * jyotiSham/muhurta_chintamani.md; docs/handoff/M2b.md section 3). The expected values are
 * read from the verses, not from the code.
 */
import { describe, expect, it } from 'vitest';
import {
  ENEMIES,
  FRIENDS,
  GANA_NAMES,
  NADI_NAMES,
  NAKSHATRAS,
  NAK_GANA,
  NAK_YONI,
  NORTH_INDIAN_V1,
  VARNA_NAMES,
  YONI_ANIMALS,
  avakhada,
  avakhadaChakra,
  nadiIndex,
  varnaRank,
  type BirthPanchang,
  type Placement,
} from '../src/index.js';

const nak = (name: (typeof NAKSHATRAS)[number]): number => NAKSHATRAS.indexOf(name);

describe('V3: varna by Moon sign (MC 6.22, L746-747)', () => {
  // "dvijā jhaṣālikarkaṭās tato nṛpā viśo 'ṅghrijāḥ": Pisces, Scorpio, Cancer are Brahmin;
  // the signs after them Kshatriya, then Vaishya, then Shudra.
  it.each([
    ['Brahmin', [11, 7, 3]],
    ['Kshatriya', [0, 8, 4]],
    ['Vaishya', [1, 9, 5]],
    ['Shudra', [2, 10, 6]],
  ] as const)('%s: signs %j', (varna, signs) => {
    for (const s of signs) expect(VARNA_NAMES[varnaRank(s)]).toBe(varna);
  });
});

describe('V3: yoni by nakshatra (MC 6.25-26, L753-762)', () => {
  const pairs: [string, (typeof NAKSHATRAS)[number][]][] = [
    ['Horse', ['Ashwini', 'Shatabhisha']], // aśvinyabhyupayor hayaḥ
    ['Buffalo', ['Swati', 'Hasta']], // svātyarkayoḥ kāsaraḥ
    ['Lion', ['Dhanishta', 'Purva Bhadrapada']], // siṃho vasvajapādbhayoḥ
    ['Elephant', ['Bharani', 'Revati']], // yāmyāntyayoḥ kuñjaraḥ
    ['Sheep', ['Pushya', 'Krittika']], // meṣo devapurohitānalabhayoḥ
    ['Monkey', ['Shravana', 'Purva Ashadha']], // karṇāmbunor vānaraḥ
    ['Mongoose', ['Uttara Ashadha']], // vaiśvābhijitos (Abhijit is not one of the 27)
    ['Serpent', ['Mrigashira', 'Rohini']], // cāndrābjayonyor ahiḥ
    ['Deer', ['Jyeshtha', 'Anuradha']], // jyeṣṭhāmaitrabhayoḥ kuraṅgaḥ
    ['Dog', ['Mula', 'Ardra']], // mūlārdrayoḥ śvā
    ['Cat', ['Punarvasu', 'Ashlesha']], // mārjāro 'ditisārpayoḥ
    ['Rat', ['Magha', 'Purva Phalguni']], // maghāyonyos unduruḥ
    ['Tiger', ['Vishakha', 'Chitra']], // vyāghro dvīśabhacitrayoḥ
    ['Cow', ['Uttara Phalguni', 'Uttara Bhadrapada']], // gaur aryamṇabudhnyarkṣayoḥ
  ];
  it('assigns every nakshatra the animal the verse gives', () => {
    const seen = new Set<number>();
    for (const [animal, naks] of pairs)
      for (const n of naks) {
        expect(YONI_ANIMALS[NAK_YONI[nak(n)] ?? -1], n).toBe(animal);
        seen.add(nak(n));
      }
    expect(seen.size).toBe(27);
  });
});

describe('V3: gana by nakshatra (MC 6.29, L771-773)', () => {
  const rakshasa = [
    'Magha',
    'Ashlesha',
    'Dhanishta',
    'Jyeshtha',
    'Mula',
    'Shatabhisha',
    'Krittika',
    'Chitra',
    'Vishakha',
  ] as const;
  const manushya = [
    'Purva Phalguni',
    'Purva Ashadha',
    'Purva Bhadrapada',
    'Uttara Phalguni',
    'Uttara Ashadha',
    'Uttara Bhadrapada',
    'Rohini',
    'Bharani',
    'Ardra',
  ] as const;
  const deva = [
    'Anuradha',
    'Punarvasu',
    'Mrigashira',
    'Shravana',
    'Revati',
    'Swati',
    'Ashwini',
    'Pushya',
    'Hasta',
  ] as const;
  it.each([
    ['Rakshasa', rakshasa],
    ['Manushya', manushya],
    ['Deva', deva],
  ] as const)('%s', (gana, naks) => {
    for (const n of naks) expect(GANA_NAMES[NAK_GANA[nak(n)] ?? -1], n).toBe(gana);
  });
});

describe('V3: nadi by nakshatra (MC 6.34, L788-792)', () => {
  it.each([
    [
      'Adi',
      [
        'Jyeshtha',
        'Mula',
        'Ardra',
        'Punarvasu',
        'Uttara Phalguni',
        'Hasta',
        'Shatabhisha',
        'Purva Bhadrapada',
        'Ashwini',
      ],
    ],
    [
      'Madhya',
      [
        'Pushya',
        'Mrigashira',
        'Chitra',
        'Anuradha',
        'Bharani',
        'Dhanishta',
        'Purva Ashadha',
        'Purva Phalguni',
        'Uttara Bhadrapada',
      ],
    ],
    [
      'Antya',
      [
        'Swati',
        'Vishakha',
        'Krittika',
        'Rohini',
        'Ashlesha',
        'Magha',
        'Uttara Ashadha',
        'Shravana',
        'Revati',
      ],
    ],
  ] as const)('%s', (nadi, naks) => {
    for (const n of naks) expect(NADI_NAMES[nadiIndex(nak(n))], n).toBe(nadi);
  });
});

describe('V3: natural friendships used by Graha Maitri (MC 6.27-28, L763-770)', () => {
  // Friends and enemies as the verse lists them; everything else is sama (neutral).
  const verse = {
    Sun: { f: ['Mars', 'Jupiter', 'Moon'], e: ['Venus', 'Saturn'] },
    Moon: { f: ['Mercury', 'Sun'], e: [] },
    Mars: { f: ['Moon', 'Jupiter', 'Sun'], e: ['Mercury'] },
    Mercury: { f: ['Venus', 'Sun'], e: ['Moon'] },
    Jupiter: { f: ['Sun', 'Mars', 'Moon'], e: ['Mercury', 'Venus'] },
    Venus: { f: ['Mercury', 'Saturn'], e: ['Moon', 'Sun'] },
    Saturn: { f: ['Venus', 'Mercury'], e: ['Moon', 'Sun', 'Mars'] },
  } as const;
  it('chart/tables.ts FRIENDS and ENEMIES equal the verse', () => {
    for (const [g, { f, e }] of Object.entries(verse)) {
      expect([...FRIENDS[g as keyof typeof FRIENDS]].sort(), g).toEqual([...f].sort());
      expect([...ENEMIES[g as keyof typeof ENEMIES]].sort(), g).toEqual([...e].sort());
    }
  });
});

describe('Avakhada of a Moon longitude', () => {
  it('Moon at 0 deg Aries: Ashwini 1, Mars/Ketu, Kshatriya, Chatushpada, Horse, Deva, Adi', () => {
    expect(avakhada(0)).toEqual({
      rashi: 0,
      nakshatra: 0,
      pada: 1,
      rashiLord: 'Mars',
      nakshatraLord: 'Ketu',
      varna: 'Kshatriya',
      vashya: 'Chatushpada',
      yoni: 'Horse',
      gana: 'Deva',
      nadi: 'Adi',
      moonDegInSign: 0,
    });
  });

  it('Vashya half signs: Sagittarius Manava then Chatushpada; Capricorn Chatushpada then Jalachara', () => {
    expect(avakhada(240 + 14.99).vashya).toBe('Manava');
    expect(avakhada(240 + 15).vashya).toBe('Chatushpada');
    expect(avakhada(270 + 14.99).vashya).toBe('Chatushpada');
    expect(avakhada(270 + 15).vashya).toBe('Jalachara');
  });

  it('the chakra adds the birth panchang and the lagna sign', () => {
    const moon: Placement = avakhada(100) as unknown as Placement;
    const p = {
      tithi: { index: 17, paksha: 'krishna', endsUtc: '' },
      tithiName: 'Dvitiya',
      vara: 'Monday',
      yoga: { index: 3, endsUtc: '' },
      yogaName: 'Saubhagya',
      karana: { halfTithi: 33, name: 'Taitila', endsUtc: '' },
    } as unknown as BirthPanchang;
    const c = avakhadaChakra({ ...moon, lon: 100 } as Placement, p, 3);
    expect(c.rashi).toBe(3);
    expect(c.tithi).toEqual({ index: 17, name: 'Dvitiya', paksha: 'krishna' });
    expect(c.karana).toBe('Taitila');
    expect(c.yoga.name).toBe('Saubhagya');
    expect(c.lagnaSign).toBe(3);
    expect(avakhadaChakra({ ...moon, lon: 100 } as Placement, p).lagnaSign).toBeUndefined();
    expect(NORTH_INDIAN_V1.sunrise).toEqual({ disc: 'upper-limb', refraction: true });
  });
});
