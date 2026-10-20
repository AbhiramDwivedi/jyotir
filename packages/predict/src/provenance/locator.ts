/** The ProvenanceRef.locator string derived from a provenance record's first source. */

const ABBREV: Readonly<Record<string, string>> = {
  'Brihat Parashara Hora Shastra': 'BPHS',
  'Brihat Jataka': 'BJ',
  Phaladeepika: 'PD',
  Saravali: 'Saravali',
  'Jataka Parijata': 'JP',
  'Muhurta Chintamani': 'MC',
  'Uttara Kalamrita': 'UK',
  'Laghu Parashari': 'LP',
  Vivahapatala: 'Vivahapatala',
};

export interface LocatorSource {
  readonly text: string;
  readonly locator: {
    readonly scheme: string;
    readonly chapter: number | string;
    readonly verse: string;
  };
}

/** e.g. "BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)". */
export function formatLocator(s: LocatorSource): string {
  const name = ABBREV[s.text] ?? s.text;
  return `${name} ${String(s.locator.chapter)}.${s.locator.verse} (${s.locator.scheme})`;
}
