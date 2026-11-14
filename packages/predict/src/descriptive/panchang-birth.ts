/**
 * Effects of birth in each tithi, karana and nithya yoga (ADR 0032). The readings come from
 * Jatakabharanam (Dhundiraja), tithiphala, yogaphala and karanaphala; BPHS gives none of them,
 * only rites (shanti) for some of these births (BPHS 85-89). Text lives in
 * content/en/descriptive/panchang-birth.json, keyed by the ids below.
 */
import { YOGA_NAMES } from '@jyotir/engine';
import type { KaranaName, Panchang, Segmented } from '@jyotir/engine';

/** Defined locally until the descriptive modules share one type (the integrator unifies it). */
export interface DescriptiveSource {
  readonly text: 'Jatakabharanam';
  readonly locator: string;
  /** True only for locators checked against a source in the session that wrote them. */
  readonly locatorChecked: boolean;
}

export interface DescriptiveEntry<Id extends string> {
  readonly id: Id;
  readonly source: DescriptiveSource;
  readonly tradition: 'classical' | 'popular';
  /** A clause of the verse left out, and why. */
  readonly omitted?: string;
}

/**
 * The text reads the fourteen named tithis once for both pakshas, then Purnima (15) and
 * Amavasya (30) on their own.
 */
export type PanchangTithiKey =
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '30';
type Kebab<S extends string> = Lowercase<S>;
export type PanchangYogaKey = Kebab<(typeof YOGA_NAMES)[number]>;
export type PanchangKaranaKey = Kebab<KaranaName>;

export type PanchangBirthId =
  | `panchang-birth.tithi.${PanchangTithiKey}`
  | `panchang-birth.karana.${PanchangKaranaKey}`
  | `panchang-birth.yoga.${PanchangYogaKey}`;

const jb = (section: string, verse: number): DescriptiveSource => ({
  text: 'Jatakabharanam',
  locator: `${section} ${String(verse)}`,
  locatorChecked: true,
});

const BODY = 'a physical description left out (STYLE.md, no body parts)';
const SHANTI_88 =
  'BPHS 88 prescribes a rite for this birth and gives no reading of the person; not used';

const TITHI: readonly [PanchangTithiKey, string?][] = [
  ['1', 'appearance clause left out'],
  ['2'],
  ['3'],
  ['4', 'the gambling clause (dyuta, uncertain in the scan) left out'],
  ['5', BODY],
  ['6', `long thighs and scars (vrana) left out: ${BODY}`],
  ['7', `wide eyes left out: ${BODY}; "daughters as children" left out`],
  ['8', 'fondness for women (kantapriti) left out'],
  ['9'],
  ['10', `long neck left out: ${BODY}`],
  ['11', `very thin (atikrisha) left out: ${BODY}`],
  ['12'],
  [
    '13',
    `long neck left out: ${BODY}; the sattva clause is left out because the Sanskrit (without) and the commentary (with) disagree`,
  ],
  [
    '14',
    'BPHS 87 reads the dark-fortnight Chaturdashi in six parts as harm to relatives; not used (STYLE.md, no death)',
  ],
  ['15', `"in the company of many young women" left out, and ${BODY}`],
  [
    '30',
    `thin body left out: ${BODY}; BPHS 86 (parents' hardship, with a rite) is not used, since it reads the parents`,
  ],
];

const YOGA: readonly [PanchangYogaKey, string?][] = [
  ['vishkambha'],
  ['priti'],
  ['ayushman', 'the long-life clause (dirghajivi) left out (STYLE.md, no longevity)'],
  ['saubhagya'],
  ['shobhana'],
  [
    'atiganda',
    `an illness word in the scanned Sanskrit is unclear and is left out; jaw and face left out: ${BODY}`,
  ],
  ['sukarma'],
  ['dhriti'],
  ['shula', 'the named pain (shula-vyatha) left out; health kept as a vague tendency (STYLE.md)'],
  ['ganda'],
  ['vriddhi'],
  ['dhruva'],
  [
    'vyaghata',
    `"one who strikes others" (ghatakarta) left out (STYLE.md, no harm); jaw and sight left out: ${BODY}`,
  ],
  ['harshana', `glossy body left out: ${BODY}`],
  ['vajra'],
  ['siddhi'],
  ['vyatipata', `the ailing body read as a vague health tendency; ${SHANTI_88}`],
  ['variyan'],
  ['parigha'],
  ['shiva', `fine form left out: ${BODY}`],
  ['siddha', `fair complexion left out: ${BODY}`],
  ['sadhya'],
  ['shubha'],
  ['shukla'],
  ['brahma'],
  ['indra', 'the phlegmatic constitution (kaphatma) left out (STYLE.md, health vague only)'],
  ['vaidhriti', SHANTI_88],
];

const KARANA: readonly [PanchangKaranaKey, string?][] = [
  ['bava'],
  ['balava'],
  ['kaulava'],
  ['taitila', `soft body and restless gaze left out: ${BODY}`],
  ['gara', `fine form left out: ${BODY}`],
  ['vanija'],
  [
    'vishti',
    `"destroys the enemy line with the sword" softened to overcoming rivals (STYLE.md, no harm); ${SHANTI_88}`,
  ],
  ['shakuni'],
  ['chatushpada', `lean body left out: ${BODY}`],
  ['naga', '"decline of the family in time" (kulakshaya) left out (STYLE.md, no fear)'],
  ['kimstughna', 'the clause on bodily weakness left out (STYLE.md)'],
];

const entry = <Id extends PanchangBirthId>(
  id: Id,
  source: DescriptiveSource,
  omitted: string | undefined,
): DescriptiveEntry<Id> =>
  omitted === undefined
    ? { id, source, tradition: 'classical' }
    : { id, source, tradition: 'classical', omitted };

/** Every entry: 16 tithis, 27 yogas, 11 karanas, in that order. */
export const PANCHANG_BIRTH_ENTRIES: readonly DescriptiveEntry<PanchangBirthId>[] = [
  ...TITHI.map(([n, o], i) =>
    entry(`panchang-birth.tithi.${n}` as const, jb('tithiphala', i + 1), o),
  ),
  ...YOGA.map(([k, o], i) => entry(`panchang-birth.yoga.${k}` as const, jb('yogaphala', i + 1), o)),
  ...KARANA.map(([k, o], i) =>
    entry(`panchang-birth.karana.${k}` as const, jb('karanaphala', i + 1), o),
  ),
];

const BY_ID = new Map(PANCHANG_BIRTH_ENTRIES.map((e) => [e.id, e]));

/** Tithi index 1..30 to the text's key: the named tithis repeat in each paksha. */
export function tithiKey(index: number): PanchangTithiKey {
  if (index === 15 || index === 30) return String(index) as PanchangTithiKey;
  return String(((index - 1) % 15) + 1) as PanchangTithiKey;
}

/**
 * The panchang over the birth-time window, as FullFacts carries it (`facts.panchang`). A
 * FactsView holds one segment and no panchang, so this reads the segmented series instead.
 */
export interface PanchangBirthSource {
  readonly panchang: Segmented<Panchang>;
}

/** The one value of a limb over the window, or undefined when it changes inside the window. */
function fixed<K>(series: Segmented<Panchang>, key: (p: Panchang) => K): K | undefined {
  const first = key(series[0].value);
  return series.every((s) => key(s.value) === first) ? first : undefined;
}

/**
 * The birth's tithi, nithya yoga and karana readings, in that order. With an uncertain birth
 * time, a limb that changes over the window is left out and only the fixed ones are returned.
 */
export function describePanchangBirth(
  source: PanchangBirthSource,
): readonly DescriptiveEntry<PanchangBirthId>[] {
  const p = source.panchang;
  const ids: PanchangBirthId[] = [];
  const t = fixed(p, (v) => tithiKey(v.tithi.index));
  if (t !== undefined) ids.push(`panchang-birth.tithi.${t}`);
  const y = fixed(p, (v) => v.yoga.index);
  const yName = y === undefined ? undefined : YOGA_NAMES[y];
  if (yName !== undefined)
    ids.push(`panchang-birth.yoga.${yName.toLowerCase() as PanchangYogaKey}`);
  const k = fixed(p, (v) => v.karana.name);
  if (k !== undefined) ids.push(`panchang-birth.karana.${k.toLowerCase() as PanchangKaranaKey}`);
  return ids.flatMap((id) => {
    const e = BY_ID.get(id);
    return e ? [e] : [];
  });
}
