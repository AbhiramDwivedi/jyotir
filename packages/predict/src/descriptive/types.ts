/**
 * The shared shape of the descriptive readings (group D, ADRs 0028-0032): one catalogue entry
 * per placement, its text in content/<locale>/descriptive/<module>.json under the same id.
 */

/** The classical texts the descriptive readings draw on. */
export type DescriptiveText = 'BPHS' | 'Brihat Jataka' | 'Phaladipika' | 'Jatakabharanam';

export interface DescriptiveSource {
  readonly text: DescriptiveText;
  /** The verse in the text's numbering (each module's header names the edition). */
  readonly locator: string;
  /** True only when the locator was checked against the edition. */
  readonly locatorChecked: boolean;
}

export interface DescriptiveEntry<Id extends string = string> {
  readonly id: Id;
  readonly source: DescriptiveSource;
  readonly tradition: 'classical' | 'popular';
  /** The clause of the verse left out of the text, and why. */
  readonly omitted?: string;
}
