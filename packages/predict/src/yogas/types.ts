/**
 * Classical yogas detected in a birth chart (M6c). A standalone list, separate
 * from the domain rules: the web report shows it as "Yogas in your chart".
 */
import type { Graha, HouseNumber } from '@jyotir/engine';

/** 'classical' when the condition is the cited verse's own; 'popular' for later or common-practice readings. */
export type YogaTradition = 'classical' | 'popular';

/** The point houses are counted from in a finding: the lagna, the Moon or the Sun. */
export type YogaFrame = 'lagna' | 'moon' | 'sun';

export type YogaGroup =
  | 'pancha-mahapurusha'
  | 'gajakesari'
  | 'chandra'
  | 'surya'
  | 'raja'
  | 'dhana'
  | 'parivartana'
  | 'viparita-raja'
  | 'neecha-bhanga'
  | 'raja-extended'
  | 'adhi'
  | 'nabhasa'
  | 'pravrajya'
  | 'daridra';

/** BPHS ch. 35 (nabhasa.ts, ADR 0024). */
export type NabhasaYogaId =
  | 'rajju'
  | 'musala'
  | 'nala'
  | 'mala'
  | 'sarpa'
  | 'gada'
  | 'sakata'
  | 'vihaga'
  | 'sringataka'
  | 'hala'
  | 'vajra'
  | 'yava'
  | 'kamala'
  | 'vapi'
  | 'yupa'
  | 'sara'
  | 'shakti'
  | 'danda'
  | 'nauka'
  | 'kuta'
  | 'chatra'
  | 'chapa'
  | 'ardhachandra'
  | 'chakra'
  | 'samudra'
  | 'vallaki'
  | 'damini'
  | 'pasha'
  | 'kedara'
  | 'shoola'
  | 'yuga'
  | 'gola';

/** BPHS ch. 39-40, Adhi (37.5) and lagna Adhi (Phaladipika 6.42) (raja-extended.ts, ADR 0025). */
export type RajaExtendedId =
  | 'raja-benefics-1-2-4'
  | 'raja-exalted-in-2nd'
  | 'raja-debilitated-in-3-6-8'
  | 'raja-trika-lords-weak'
  | 'raja-10th-lord-aspects-lagna'
  | 'raja-trika-lord-debilitated-aspects-lagna'
  | 'raja-lords-aspect-lagna'
  | 'raja-debilitated-upachaya'
  | 'raja-5th-9th-lords'
  | 'raja-4th-10th-exchange'
  | 'raja-lords-with-9th-lord'
  | 'raja-4th-10th-with-trikona-lord'
  | 'raja-5th-lord-in-kendra'
  | 'raja-jupiter-9th-venus'
  | 'raja-moon-venus'
  | 'raja-vargottama-lagna'
  | 'raja-exalted-count'
  | 'raja-exalted-benefic-kendra'
  | 'raja-benefics-kendra-malefics-upachaya'
  | 'raja-sambandha-11th-lord'
  | 'raja-sambandha-1st-10th-exchange'
  | 'raja-sambandha-1st-5th-lords'
  | 'adhi'
  | 'lagna-adhi';

/** BPHS ch. 79 and 42 (pravrajya-daridra.ts, ADR 0026). */
export type PravrajyaDaridraId =
  | 'pravrajya'
  | 'pravrajya-janma-lord'
  | 'pravrajya-tirthakrit'
  | 'pravrajya-diksita-raja'
  | 'daridra-lagna-12-exchange'
  | 'daridra-lagna-6-exchange'
  | 'daridra-ketu-moon-lagna'
  | 'daridra-lagna-lord-trika'
  | 'daridra-lagna-lord-afflicted'
  | 'daridra-5-9-lords'
  | 'daridra-malefic-lagna'
  | 'daridra-trika-lords'
  | 'daridra-reversed'
  | 'daridra-second-mars-saturn'
  | 'daridra-second-sun-saturn';

export type YogaId =
  | 'ruchaka'
  | 'bhadra'
  | 'hamsa'
  | 'malavya'
  | 'shasha'
  | 'ruchaka-from-moon'
  | 'bhadra-from-moon'
  | 'hamsa-from-moon'
  | 'malavya-from-moon'
  | 'shasha-from-moon'
  | 'gajakesari'
  | 'sunapha'
  | 'anapha'
  | 'durudhara'
  | 'kemadruma'
  | 'kemadruma-cancelled'
  | 'vesi'
  | 'vasi'
  | 'ubhayachari'
  | 'raja-yoga'
  | 'yogakaraka'
  | 'node-yogakaraka'
  | 'dhana-yoga'
  | 'dhana-yoga-extended'
  | 'maha-parivartana'
  | 'khala-parivartana'
  | 'dainya-parivartana'
  | 'harsha'
  | 'sarala'
  | 'vimala'
  | 'neecha-bhanga'
  | 'neecha-bhanga-popular'
  | RajaExtendedId
  | NabhasaYogaId
  | PravrajyaDaridraId;

export interface YogaSource {
  readonly text: 'BPHS' | 'Phaladipika' | 'Brihat Jataka';
  /** Chapter (and verse where known), in the BPHS e-text numbering the repo uses. */
  readonly locator: string;
  /** True only when the locator was checked against the repo's e-text research (docs/spec). */
  readonly locatorChecked: boolean;
  readonly reviewStatus: 'draft';
}

/** What a yoga is and when it holds: one entry per YogaId. */
export interface YogaDefinition {
  readonly id: YogaId;
  readonly group: YogaGroup;
  /** English name, e.g. 'Ruchaka yoga'. */
  readonly name: string;
  /** Sanskrit name in Devanagari, e.g. 'रुचक योग'. */
  readonly sanskrit: string;
  readonly frame: YogaFrame;
  /** The exact condition implemented, in one sentence. */
  readonly condition: string;
  /** One plain-English sentence on what the texts read in it. */
  readonly meaning: string;
  readonly source: YogaSource;
  readonly tradition: YogaTradition;
  /** True when the condition cannot be evaluated without the lagna (birth time). */
  readonly needsLagna: boolean;
  /**
   * Set on a yoga that holds in a large share of charts (ADR 0027). A report lists its findings
   * after the others, under a note that it is a common combination.
   */
  readonly common?: true;
}

/** A graha's lordships from the lagna, as a yoga uses them. */
export interface YogaLordship {
  readonly graha: Graha;
  readonly houses: readonly HouseNumber[];
}

/** One yoga present in the chart. A yoga can occur several times (one per pair of lords, say). */
export interface YogaFinding {
  readonly id: YogaId;
  /** Unique within a report, e.g. 'raja-yoga:Mars+Saturn'. */
  readonly key: string;
  readonly group: YogaGroup;
  readonly name: string;
  readonly sanskrit: string;
  readonly frame: YogaFrame;
  /** The grahas the condition names, in GRAHAS order. */
  readonly grahas: readonly Graha[];
  /** The houses those grahas occupy, counted from the frame (lagna, Moon or Sun), same order. */
  readonly houses: readonly HouseNumber[];
  /** Lordships from the lagna, for the yogas built on house lords. */
  readonly lordships: readonly YogaLordship[];
  /** The satisfied clauses, in plain English (for example 'conjunction', 'mutual aspect'). */
  readonly via: readonly string[];
  readonly meaning: string;
  /** `source.locatorChecked === false` means the citation is unverified; a UI should show it so. */
  readonly source: YogaSource;
  readonly tradition: YogaTradition;
  /**
   * Set only on a `found` finding that holds in every time segment but with
   * different details (houses, lordships or clauses) in some of them, because
   * the lagna changes. The finding then shows the first segment's details.
   */
  readonly detailsVary?: true;
}

/** Whether a yoga's condition could be evaluated for this chart. */
export type YogaCheckStatus = 'evaluated' | 'partial' | 'not-evaluated';

export interface YogaCheck {
  readonly definition: YogaDefinition;
  /** 'partial': only the Moon-based half was evaluated (birth time unknown). */
  readonly status: YogaCheckStatus;
}

export interface YogaReport {
  /** Yogas present over the whole possible birth-time range. */
  readonly found: readonly YogaFinding[];
  /** Yogas present for part of the possible birth-time range only. */
  readonly timeDependent: readonly YogaFinding[];
  /** Every yoga checked, present or not, with whether it could be evaluated. */
  readonly checked: readonly YogaCheck[];
}
