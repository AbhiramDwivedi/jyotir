/**
 * Ashtakoota Guna Milan (36 points) with the Muhurta Chintamani exceptions as separate findings.
 * The itemised score is exactly reference/python/horoscope/match.py; exceptions never change it.
 */
import type {
  Avakhada,
  Facts,
  MatchInput,
  Segmented,
  SignIndex,
  TimeSegment,
} from '../contracts.js';
import { NAKSHATRAS, SIGNS } from '../chart/tables.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import {
  kootaExceptions,
  type KootaException,
  type MatchPartner,
  type UnevaluatedException,
} from './exceptions.js';
import { rawKootas, type RawKoota } from './kootas.js';

export interface KootaResult extends RawKoota {
  readonly exceptions: readonly KootaException[];
  readonly unevaluated: readonly UnevaluatedException[];
  /** The raw dosha holds and at least one located exception cancels it. */
  readonly doshaCancelled: boolean;
}

export interface AshtakootaResult {
  readonly groom: { readonly nakshatra: string; readonly sign: string };
  readonly bride: { readonly nakshatra: string; readonly sign: string };
  /** The eight kootas in order Varna..Nadi, scores unchanged by exceptions. */
  readonly kootas: readonly KootaResult[];
  readonly total: number;
  readonly max: 36;
  /** Raw doshas, as match.py reports them. */
  readonly nadiDosha: boolean;
  readonly bhakootDosha: boolean;
}

export function ashtakoota(
  groom: MatchPartner,
  bride: MatchPartner,
  profile: ConventionProfile,
): AshtakootaResult {
  const raw = rawKootas(groom, bride);
  const ex = kootaExceptions(groom, bride, raw, profile.kootaExceptions);
  const kootas = raw.map((k): KootaResult => {
    const exceptions = ex.found.filter((e) => e.koota === k.koota);
    return {
      ...k,
      exceptions,
      unevaluated: ex.unevaluated.filter((e) => e.koota === k.koota),
      doshaCancelled: k.dosha && exceptions.length > 0,
    };
  });
  const flag = (name: string): boolean => kootas.find((k) => k.koota === name)?.dosha ?? false;
  return {
    groom: { nakshatra: NAKSHATRAS[groom.nakshatra], sign: SIGNS[groom.rashi] },
    bride: { nakshatra: NAKSHATRAS[bride.nakshatra], sign: SIGNS[bride.rashi] },
    kootas,
    total: kootas.reduce((s, k) => s + k.score, 0),
    max: 36,
    nadiDosha: flag('Nadi'),
    bhakootDosha: flag('Bhakoot'),
  };
}

/** One match result per pair of the partners' Avakhada segments (uncertainty windows). */
export interface SegmentPairResult {
  readonly groom: TimeSegment<unknown>;
  readonly bride: TimeSegment<unknown>;
  readonly result: AshtakootaResult;
}

export function matchSegments(input: MatchInput, profile: ConventionProfile): SegmentPairResult[] {
  const pairs: SegmentPairResult[] = [];
  const g: Segmented<MatchPartner> = input.groom;
  const b: Segmented<MatchPartner> = input.bride;
  for (const gs of g)
    for (const bs of b)
      pairs.push({ groom: gs, bride: bs, result: ashtakoota(gs.value, bs.value, profile) });
  return pairs;
}

/** Each Avakhada segment as a MatchPartner; the Moon's navamsa follows from its pada. */
function partnerSegments(s: Segmented<Avakhada>): Segmented<MatchPartner> {
  return s.map((seg) => ({
    ...seg,
    value: {
      ...seg.value,
      // D9 sign = pada units (nakshatra * 4 + pada - 1) mod 12, as varga.ts navamsaSign
      moonNavamsa: ((seg.value.nakshatra * 4 + seg.value.pada - 1) % 12) as SignIndex,
    },
  })) as unknown as Segmented<MatchPartner>;
}

/**
 * Ashtakoota for two people straight from their Facts: every pair of the partners' Avakhada
 * segments (two-valued Moon with an uncertain time), so no manual wiring is needed.
 */
export function matchFromFacts(
  groom: Pick<Facts, 'avakhada'>,
  bride: Pick<Facts, 'avakhada'>,
  profile: ConventionProfile,
): SegmentPairResult[] {
  return matchSegments(
    { groom: partnerSegments(groom.avakhada), bride: partnerSegments(bride.avakhada) },
    profile,
  );
}
