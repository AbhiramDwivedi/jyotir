/**
 * The shared shape of the descriptive readings (group D, ADRs 0028-0032): one catalogue entry
 * per placement, its text in content/<locale>/descriptive/<module>.json under the same id.
 */
import type { Domain } from '@jyotir/engine';

/** The classical texts the descriptive readings draw on. */
export type DescriptiveText = 'BPHS' | 'Brihat Jataka' | 'Phaladipika' | 'Jatakabharanam';

export interface DescriptiveSource {
  readonly text: DescriptiveText;
  /** The verse in the text's numbering (each module's header names the edition). */
  readonly locator: string;
  /** True only when the locator was checked against the edition. */
  readonly locatorChecked: boolean;
}

/**
 * A report domain the reading's text speaks to, and which way (ADR 0033). The report compares
 * it with that domain's verdict and, when they disagree, says the domain verdict takes precedence.
 */
export interface DescriptiveLean {
  readonly domain: Domain;
  readonly direction: 'supportive' | 'challenging';
}

/** Leans keyed by entry id: the per-module DOMAINS tables. */
export type DomainLeans = Readonly<Record<string, readonly DescriptiveLean[]>>;

export interface DescriptiveEntry<Id extends string = string> {
  readonly id: Id;
  readonly source: DescriptiveSource;
  readonly tradition: 'classical' | 'popular';
  /** The clause of the verse left out of the text, and why. */
  readonly omitted?: string;
  /** The report domains the text speaks to (from the module's DOMAINS table); absent for none. */
  readonly domains?: readonly DescriptiveLean[];
}
