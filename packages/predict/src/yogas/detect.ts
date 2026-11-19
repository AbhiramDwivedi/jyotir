/**
 * Yoga detection over one time segment (a FactsView). Pure: every condition
 * reads D1 signs, lordship from the lagna and the engine's whole-sign graha
 * drishti (BPHS 26.3-4, chart/aspects.ts). The conditions are spelled out in
 * catalog.ts and docs/handoff/M6c-yogas.md.
 */
import { EXALT, GRAHAS, SIGN_LORDS } from '@jyotir/engine';
import type { Graha, HouseNumber, SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import { KEMADRUMA_VIA, MAHAPURUSHA, yogaDefinition } from './catalog.js';
import { detectNabhasa } from './nabhasa.js';
import { detectDaridra, detectPravrajya } from './pravrajya-daridra.js';
import { detectRajaExtended } from './raja-extended.js';
import type { YogaFinding, YogaFrame, YogaId, YogaLordship } from './types.js';

type Seven = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
const SEVEN: readonly Seven[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
/** The grahas that form Chandra and Surya yogas: neither luminary, no node. */
const FIVE: readonly Graha[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const HOUSES: readonly HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const KENDRA: readonly HouseNumber[] = [1, 4, 7, 10];
const TRIKONA: readonly HouseNumber[] = [1, 5, 9];
const DUSTHANA: readonly HouseNumber[] = [6, 8, 12];

const mod12 = (n: number): SignIndex => (((n % 12) + 12) % 12) as SignIndex;
/** Whole-sign house of `sign` counted from `anchor` (anchor = house 1). */
const houseFrom = (anchor: SignIndex, sign: SignIndex): HouseNumber =>
  (mod12(sign - anchor) + 1) as HouseNumber;
const debilSign = (g: Seven): SignIndex => mod12(EXALT[g] + 6);
/** SIGN_LORDS is a 12-entry table indexed by SignIndex, so the lookup is total. */
const lordOfSign = (s: SignIndex): Seven => SIGN_LORDS[s] as Seven;
const byGrahaOrder = (gs: readonly Graha[]): Graha[] => GRAHAS.filter((g) => gs.includes(g));
const ord = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${String(n)}${s[(v - 20) % 10] ?? s[v] ?? 'th'}`;
};

/** Every yoga present in one time segment, in catalog order within each group. */
/** The popular relief over kemadruma: the five grahas in a kendra from the Moon (the Moon's own sign counts). */
export function reliefGrahas(view: FactsView): readonly Graha[] {
  const moon = view.planet('Moon').sign;
  return FIVE.filter((g) => KENDRA.includes(houseFrom(moon, view.planet(g).sign)));
}

export function detectYogas(view: FactsView): YogaFinding[] {
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const lagna = view.lagnaSign();
  const moon = sign('Moon');
  const sun = sign('Sun');
  const anchorOf = (frame: YogaFrame): SignIndex | undefined =>
    frame === 'lagna' ? lagna : frame === 'moon' ? moon : sun;

  const lordshipOf = (g: Graha): HouseNumber[] =>
    lagna === undefined ? [] : HOUSES.filter((h) => SIGN_LORDS[mod12(lagna + h - 1)] === g);
  const lordOf = (h: HouseNumber): Graha | undefined => view.houseLord('lagna', h);
  const owns = (g: Graha, hs: readonly HouseNumber[]): boolean =>
    lordshipOf(g).some((h) => hs.includes(h));
  const aspects = (from: Graha, to: Graha): boolean => view.aspectorsOfGraha(to).includes(from);
  const mutualAspect = (a: Graha, b: Graha): boolean => aspects(a, b) && aspects(b, a);
  const exchange = (a: Graha, b: Graha): boolean =>
    a !== b && SIGN_LORDS[sign(a)] === b && SIGN_LORDS[sign(b)] === a;

  const out: YogaFinding[] = [];
  const push = (
    id: YogaId,
    keyPart: string,
    grahas: readonly Graha[],
    via: readonly string[],
    withLordships = false,
  ): void => {
    const d = yogaDefinition(id);
    const gs = byGrahaOrder(grahas);
    const anchor = anchorOf(d.frame);
    out.push({
      id,
      key: keyPart === '' ? id : `${id}:${keyPart}`,
      group: d.group,
      name: d.name,
      sanskrit: d.sanskrit,
      frame: d.frame,
      grahas: gs,
      houses: anchor === undefined ? [] : gs.map((g) => houseFrom(anchor, sign(g))),
      lordships: withLordships
        ? gs.map((g): YogaLordship => ({ graha: g, houses: lordshipOf(g) }))
        : [],
      via,
      meaning: d.meaning,
      source: d.source,
      tradition: d.tradition,
    });
  };

  // 1. Pancha Mahapurusha: own or exaltation sign in a kendra (BPHS ch. 75); from the Moon, popular.
  for (const m of MAHAPURUSHA) {
    const s = sign(m.graha);
    const via = [
      ...(SIGN_LORDS[s] === m.graha ? ['own sign'] : []),
      ...(EXALT[m.graha] === s ? ['exaltation sign'] : []),
    ];
    if (via.length === 0) continue;
    if (lagna !== undefined && KENDRA.includes(houseFrom(lagna, s)))
      push(m.id, '', [m.graha], [...via, `${ord(houseFrom(lagna, s))} from the lagna`]);
    if (KENDRA.includes(houseFrom(moon, s)))
      push(
        `${m.id}-from-moon`,
        '',
        [m.graha],
        [...via, `${ord(houseFrom(moon, s))} from the Moon`],
      );
  }

  // 2. Gajakesari: Jupiter in a kendra from the Moon.
  const jupFromMoon = houseFrom(moon, sign('Jupiter'));
  if (KENDRA.includes(jupFromMoon))
    push('gajakesari', '', ['Moon', 'Jupiter'], [`Jupiter ${ord(jupFromMoon)} from the Moon`]);

  // 3 and 4. Chandra and Surya yogas: the five grahas in the 2nd / 12th from the luminary.
  const flank = (
    anchor: SignIndex,
    luminary: Graha,
    ids: { second: YogaId; twelfth: YogaId; both: YogaId },
  ): { in2: Graha[]; in12: Graha[] } => {
    const in2 = FIVE.filter((g) => houseFrom(anchor, sign(g)) === 2);
    const in12 = FIVE.filter((g) => houseFrom(anchor, sign(g)) === 12);
    const via = [
      ...in2.map((g) => `${g} 2nd from the ${luminary}`),
      ...in12.map((g) => `${g} 12th from the ${luminary}`),
    ];
    if (in2.length > 0 && in12.length > 0) push(ids.both, '', [luminary, ...in2, ...in12], via);
    else if (in2.length > 0) push(ids.second, '', [luminary, ...in2], via);
    else if (in12.length > 0) push(ids.twelfth, '', [luminary, ...in12], via);
    return { in2, in12 };
  };
  const c = flank(moon, 'Moon', { second: 'sunapha', twelfth: 'anapha', both: 'durudhara' });
  // Kemadruma (BPHS 37.11-12) forms by either route. (1) No graha but the Sun in the 1st, 2nd or
  // 12th from the Moon: none of the five in the Moon's own sign or on either side. (2) No graha
  // but the Moon in a kendra from the lagna: none of the Sun and the five there (needs the lagna).
  const withMoon = FIVE.filter((g) => sign(g) === moon);
  const routeMoon = c.in2.length === 0 && c.in12.length === 0 && withMoon.length === 0;
  const lagnaKendraGrahas: readonly Graha[] = ['Sun', ...FIVE];
  const routeLagna =
    lagna !== undefined &&
    lagnaKendraGrahas.every((g) => !KENDRA.includes(houseFrom(lagna, sign(g))));
  if (routeMoon || routeLagna) {
    push(
      'kemadruma',
      '',
      ['Moon'],
      [...(routeMoon ? [KEMADRUMA_VIA.moon] : []), ...(routeLagna ? [KEMADRUMA_VIA.lagna] : [])],
    );
    const kendra = reliefGrahas(view);
    if (kendra.length > 0)
      push(
        'kemadruma-cancelled',
        '',
        ['Moon', ...kendra],
        kendra.map((g) => `${g} ${ord(houseFrom(moon, sign(g)))} from the Moon`),
      );
  }
  flank(sun, 'Sun', { second: 'vesi', twelfth: 'vasi', both: 'ubhayachari' });

  if (lagna !== undefined) {
    // 5. Raja yoga: a kendra lord and a trikona lord associated (BPHS 34.11-12, 34.15).
    const trika = (g: Graha): boolean => owns(g, DUSTHANA);
    const association = (a: Graha, b: Graha): string[] => [
      ...(sign(a) === sign(b) ? ['conjunction'] : []),
      ...(mutualAspect(a, b) ? ['mutual aspect'] : []),
      ...(exchange(a, b) ? ['sign exchange'] : []),
    ];
    for (const [i, a] of SEVEN.entries())
      for (const b of SEVEN.slice(i + 1)) {
        const pairs =
          (owns(a, KENDRA) && owns(b, TRIKONA)) || (owns(a, TRIKONA) && owns(b, KENDRA));
        if (!pairs || trika(a) || trika(b)) continue;
        const via = association(a, b);
        if (via.length > 0) push('raja-yoga', `${a}+${b}`, [a, b], via, true);
      }

    // Yogakaraka: one graha owning a kendra (4, 7, 10) and a trikona (5, 9) (BPHS 34.13).
    for (const g of SEVEN)
      if (owns(g, [4, 7, 10]) && owns(g, [5, 9])) {
        const h = houseFrom(lagna, sign(g));
        const placed = KENDRA.includes(h) || TRIKONA.includes(h);
        push(
          'yogakaraka',
          g,
          [g],
          [placed ? 'placed in a kendra or trikona' : 'by lordship only'],
          true,
        );
      }

    // Rahu or Ketu as yogakaraka (BPHS 34.17).
    for (const n of ['Rahu', 'Ketu'] as const) {
      const h = houseFrom(lagna, sign(n));
      const linked = (lord: Graha): boolean => sign(lord) === sign(n) || aspects(lord, n);
      const lords = SEVEN.filter(
        (g) =>
          ((KENDRA.includes(h) && owns(g, TRIKONA)) || (TRIKONA.includes(h) && owns(g, KENDRA))) &&
          linked(g),
      );
      if (lords.length > 0)
        push(
          'node-yogakaraka',
          n,
          [n, ...lords],
          lords.map((g) => `${g} ${sign(g) === sign(n) ? 'joins' : 'aspects'} ${n}`),
          true,
        );
    }

    // 6. Dhana yoga: a 2nd/11th lord with a 5th/9th lord (BPHS 41.16), wider links popular.
    for (const [i, a] of SEVEN.entries())
      for (const b of SEVEN.slice(i + 1)) {
        const wealthWith = (w: Graha, t: Graha, trines: readonly HouseNumber[]): boolean =>
          owns(w, [2, 11]) && owns(t, trines);
        if (sign(a) === sign(b) && (wealthWith(a, b, [5, 9]) || wealthWith(b, a, [5, 9]))) {
          push('dhana-yoga', `${a}+${b}`, [a, b], ['conjunction'], true);
          continue;
        }
        if (!wealthWith(a, b, [1, 5, 9]) && !wealthWith(b, a, [1, 5, 9])) continue;
        const via = [
          ...(sign(a) === sign(b) ? ['conjunction with the lagna lord'] : []),
          ...(mutualAspect(a, b) ? ['mutual aspect'] : []),
          ...(exchange(a, b) ? ['sign exchange'] : []),
        ];
        if (via.length > 0) push('dhana-yoga-extended', `${a}+${b}`, [a, b], via, true);
      }

    // 7. Parivartana, classified as in Phaladipika ch. 6.
    for (const [i, a] of SEVEN.entries())
      for (const b of SEVEN.slice(i + 1)) {
        if (!exchange(a, b)) continue;
        const hs = [houseFrom(lagna, sign(a)), houseFrom(lagna, sign(b))];
        const id: YogaId = hs.some((h) => DUSTHANA.includes(h))
          ? 'dainya-parivartana'
          : hs.includes(3)
            ? 'khala-parivartana'
            : 'maha-parivartana';
        push(id, `${a}+${b}`, [a, b], [`houses ${hs.map(String).join(' and ')} exchanged`], true);
      }

    // 8. Viparita raja yoga: the 6th, 8th or 12th lord in the 6th, 8th or 12th.
    for (const [house, id] of [
      [6, 'harsha'],
      [8, 'sarala'],
      [12, 'vimala'],
    ] as const) {
      const lord = lordOf(house);
      if (lord === undefined) continue;
      const h = houseFrom(lagna, sign(lord));
      if (DUSTHANA.includes(h)) push(id, '', [lord], [`${ord(house)} lord in the ${ord(h)}`], true);
    }
  }

  // 9. Neecha bhanga for each debilitated graha (Phaladipika 7.26; other links popular).
  const kendraFrom = (x: Graha): string[] => [
    ...(lagna !== undefined && KENDRA.includes(houseFrom(lagna, sign(x))) ? ['the lagna'] : []),
    ...(x !== 'Moon' && KENDRA.includes(houseFrom(moon, sign(x))) ? ['the Moon'] : []),
  ];
  for (const g of SEVEN) {
    const s = sign(g);
    if (s !== debilSign(g)) continue;
    const dispositor = lordOfSign(s);
    const exaltLord = lordOfSign(EXALT[g]);
    const classical: string[] = [];
    const classicalGrahas: Graha[] = [g];
    for (const [who, label] of [
      [dispositor, 'lord of the debilitation sign'],
      [exaltLord, 'lord of the exaltation sign'],
    ] as const) {
      // A graha does not cancel its own debilitation: Mercury in Pisces is the lord of its own
      // exaltation sign (Virgo), and PD 7.26 reads support from another graha.
      if (who === g) continue;
      const from = kendraFrom(who);
      if (from.length === 0) continue;
      classical.push(`${who}, ${label}, in a kendra from ${from.join(' and ')}`);
      classicalGrahas.push(who);
    }
    if (classical.length > 0) push('neecha-bhanga', g, classicalGrahas, classical);

    const popular: string[] = [];
    const popularGrahas: Graha[] = [g];
    const exaltedHere = SEVEN.find((x) => EXALT[x] === s);
    if (exaltedHere !== undefined) {
      const from = kendraFrom(exaltedHere);
      if (from.length > 0) {
        popular.push(
          `${exaltedHere}, exalted in this sign, in a kendra from ${from.join(' and ')}`,
        );
        popularGrahas.push(exaltedHere);
      }
    }
    if (sign(dispositor) === s || aspects(dispositor, g)) {
      popular.push(
        `${dispositor}, lord of the debilitation sign, ${sign(dispositor) === s ? 'joins' : 'aspects'} ${g}`,
      );
      popularGrahas.push(dispositor);
    }
    if (popular.length > 0) push('neecha-bhanga-popular', g, popularGrahas, popular);
  }

  // BPHS group C (ADR 0024-0027): each module builds findings of the same shape.
  out.push(
    ...detectRajaExtended(view),
    ...detectNabhasa(view),
    ...detectPravrajya(view),
    ...detectDaridra(view),
  );
  return out;
}
