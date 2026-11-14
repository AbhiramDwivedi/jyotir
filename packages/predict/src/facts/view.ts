/**
 * FactsView over one time segment of Facts. Only the fields in FactsSource
 * are reachable from rules; segmentation lives in segments.ts.
 */
import { GRAHAS, SIGN_LORDS, isNode } from '@jyotir/engine';
import type {
  Aspect,
  Facts,
  Frame,
  Graha,
  HouseNumber,
  LagnaFrame,
  Paksha,
  PlanetFact,
  Shadbala,
  SignIndex,
  VargaChart,
} from '@jyotir/engine';
import { functionalNature } from '../functional-nature/index.js';
import type { FactsView, PlanetView } from '../types.js';
import { signDignity } from './dignity.js';
import { naturalNature } from './nature.js';

/** The part of Facts the predict layer reads at all. */
export type FactsSource = Pick<
  Facts,
  | 'resolved'
  | 'lagnaFrame'
  | 'planets'
  | 'vargas'
  | 'aspects'
  | 'conjunctions'
  | 'paksha'
  | 'strength'
>;

/** The values of FactsSource at one instant of the window. */
export interface FactsSnapshot {
  readonly lagnaFrame: LagnaFrame | undefined;
  readonly planets: Readonly<Record<Graha, PlanetFact>>;
  readonly vargas: Readonly<Partial<Record<'D7' | 'D9' | 'D10', VargaChart>>>;
  readonly aspects: readonly Aspect[];
  readonly conjunctions: readonly (readonly Graha[])[];
  readonly paksha: Paksha;
  /** Shadbala (M5); undefined when the birth time is unknown or the facts carry no strength. */
  readonly shadbala: Shadbala | undefined;
}

const mod12 = (n: number): SignIndex => (((n % 12) + 12) % 12) as SignIndex;

export function factsView(s: FactsSnapshot): FactsView {
  const vargaSign = (varga: 'D7' | 'D9' | 'D10', g: Graha): SignIndex | undefined =>
    s.vargas[varga]?.signs[g];
  const anchorSign = (frame: Frame): SignIndex | undefined => {
    switch (frame) {
      case 'lagna':
        return s.lagnaFrame?.lagna.sign;
      case 'moon':
        return s.planets.Moon.sign;
      case 'D7':
      case 'D9':
      case 'D10':
        return s.vargas[frame]?.lagnaSign;
    }
  };
  const signIn = (frame: Frame, g: Graha): SignIndex | undefined =>
    frame === 'D7' || frame === 'D9' || frame === 'D10' ? vargaSign(frame, g) : s.planets[g].sign;
  const houseSign = (frame: Frame, house: HouseNumber): SignIndex | undefined => {
    const a = anchorSign(frame);
    return a === undefined ? undefined : mod12(a + house - 1);
  };
  const houseOf = (frame: Frame, g: Graha): HouseNumber | undefined => {
    if (frame === 'lagna' && s.lagnaFrame) return s.lagnaFrame.planetHouses[g];
    const a = anchorSign(frame);
    const sign = signIn(frame, g);
    return a === undefined || sign === undefined
      ? undefined
      : ((mod12(sign - a) + 1) as HouseNumber);
  };
  const d1Signs = Object.fromEntries(GRAHAS.map((g) => [g, s.planets[g].sign])) as Record<
    Graha,
    SignIndex
  >;
  const aspectors = (hit: (a: Aspect) => boolean): readonly Graha[] => [
    ...new Set(s.aspects.filter(hit).map((a) => a.from)),
  ];
  return {
    timeKnown: s.lagnaFrame !== undefined,
    lagnaSign: () => s.lagnaFrame?.lagna.sign,
    planet: (g): PlanetView => {
      const p = s.planets[g];
      return {
        graha: g,
        sign: p.sign,
        degInSign: p.degInSign,
        dignity: p.dignity.state,
        combust: p.combust,
        retro: p.retro,
      };
    },
    vargaSign,
    vargaLagnaSign: (varga) => s.vargas[varga]?.lagnaSign,
    vargottama: () => s.vargas.D9?.vargottama ?? [],
    aspects: () => s.aspects,
    conjunctions: () => s.conjunctions,
    paksha: () => s.paksha,
    anchorSign,
    houseSign,
    houseLord: (frame, house) => {
      if (frame === 'lagna' && s.lagnaFrame) return s.lagnaFrame.houses[house - 1]?.lord;
      const sign = houseSign(frame, house);
      return sign === undefined ? undefined : SIGN_LORDS[sign];
    },
    houseOf,
    occupants: (frame, house) =>
      anchorSign(frame) === undefined
        ? undefined
        : GRAHAS.filter((g) => houseOf(frame, g) === house),
    signIn,
    dignityIn: (frame, g) => {
      if (frame === 'lagna' || frame === 'moon') return s.planets[g].dignity.state;
      const sign = vargaSign(frame, g);
      return sign === undefined ? undefined : signDignity(g, sign);
    },
    aspectorsOfSign: (sign) => aspectors((a) => a.target.kind === 'sign' && a.target.sign === sign),
    aspectorsOfGraha: (g) => aspectors((a) => a.target.kind === 'graha' && a.target.graha === g),
    conjunctWith: (g) => GRAHAS.filter((o) => o !== g && d1Signs[o] === d1Signs[g]),
    nature: (g, scheme) => naturalNature(g, d1Signs, s.paksha, scheme),
    moonWaning: () => s.paksha === 'krishna',
    shadbala: (g) => (isNode(g) ? undefined : s.shadbala?.[g]),
    functionalNature: (g) => {
      const lagna = s.lagnaFrame?.lagna.sign;
      return lagna === undefined ? undefined : functionalNature(lagna, g);
    },
  };
}
