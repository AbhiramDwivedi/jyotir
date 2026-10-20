# Per-rule provenance record (spec v1.1.0-draft)

Status: **draft, M0b**. Refines plan §9. Schema: [`provenance.schema.json`](provenance.schema.json) (JSON Schema 2020-12). Example: [`examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json`](examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json). Check: `uv run --no-project --with jsonschema python docs/spec/tools/validate_provenance.py <record.json>`. This validates the schema itself, the example, twenty negative cases that must be rejected and one positive variant (a draft NOT LOCATED source). It reads files as UTF-8, finds the schema relative to the script, and exits non-zero if the example fails or any negative case is accepted.

## 1. Purpose

Every prediction rule, at every version, has exactly one record. The record lets anyone audit the chain *verse → our translation → our interpretation → code → tests* without access to copyrighted material:
- The Sanskrit is public domain.
- The translation and interpretation are ours, licensed CC BY-SA 4.0.
- Copyrighted works appear only as `crossChecks`, each a locator plus agrees/disagrees.

## 2. Fields

| Field | Required | Meaning / constraint |
|---|---|---|
| `schemaVersion` | yes | `"1.0.0"` |
| `rule` | yes | `<domain>.<family>.<slug>@<major>`, e.g. `marriage.bhavesh.7th-lord-in-dusthana@1`. A change of meaning bumps `@major` and creates a new record; the old record stays |
| `family` | yes | `bhava` · `bhavesh` · `karaka` · `yoga` · `strength` · `popular`. It must match the family segment in `rule` (enforced by the schema) |
| `domain` | yes | One of the `Domain` values in `contracts.ts`. It must equal the first segment of `rule` (enforced by the schema) |
| `frames` | yes | The frames the rule is evaluated in: `lagna`, `moon`, `D9`, `D10` |
| `direction` | yes | Default direction of a match: `supports` / `afflicts` / `modifies` |
| `popularTradition`, `definition` | conditional | For "Popular tradition, not in classical texts" items (plan §2). The family must be `popular`, `definition` is required, and `sources` may be empty. These rules never enter decision tables |
| `sources[]` | yes; ≥ 1 for classical rules | See §3 |
| `interpretation` | yes | How the verse becomes logic: thresholds, which dignities count, what was chosen where the verse is ambiguous |
| `noteEn` | yes | The reader's note (shown in the Why? panel): one to three plain English sentences on any editorial choice or uncertain reading, with no software or process terms (no rule ids, file names, open-question ids) |
| `exceptions[]` | yes (may be empty) | Rule ids that cancel or modify this one (e.g. neecha bhanga). Must not contain the record's own id (checked by the validator script: JSON Schema cannot compare two instance values) |
| `crossChecks[]` | yes (may be empty) | `{work, locator, agrees: true\|false\|"partly", note≤200 chars}`. For copyrighted works the note holds **facts only or a one-line paraphrase; never a quotation** |
| `tests[]` | yes; ≥ 1 | Fixture ids `V1/…`, `V2/…` or `V3/…`. CI checks that each exists |
| `independentFixture` | required when `review.status = reviewed` | A V3 fixture written from the verse or a worked example by an agent that did not see the rule code (plan §11) |
| `review` | yes | `{status: draft\|verse-checked\|reviewed, by[] (≥ 1 non-empty name), date}` |
| `disputes[]` | no | `{id, choice, why}`. References dispute ids such as `D-Ta-1` in `functional-nature.md` |

## 3. `sources[]` entry

| Field | Meaning |
|---|---|
| `text` | One of an enumerated list of works (extended by schema bump) |
| `edition` | The **PD printed edition** the locator is checked against: `{id, year, publicDomain, scanUrl?}`. **`null` is allowed** while no printed edition has been identified, which is the state of every source in M0b (see `sources.md` §4) |
| `etext` | `{url, commit, lines?, licence, retrieved}`. `licence` quotes the host's terms line, or says `none stated` / `NOT VERIFIED`. Never paraphrase it into something more permissive |
| `locator` | `{scheme, chapter, verse, searched?}`. `scheme` says **whose numbering**, e.g. `etext:sanskrit/raw_etexts@1ee0342b`, because e-text and printed numbering can differ. `verse` is `"12"`, `"12a"`, `"11-12"`, or `"NOT LOCATED"`, which **requires** `searched` |
| `verseSa` | The Sanskrit in Devanagari, quoted from the e-text. A non-empty string when the verse is located; `null` when NOT LOCATED |
| `normalisation` | Exactly which e-text corruptions were corrected (e.g. `श्भु` → शुभ) |
| `uncertainReadings[]` | Each uncertain akshara or word, with the alternative |
| `translationEn` | **Our** translation, a non-empty string when located and `null` when NOT LOCATED. Never a copyrighted translation, even paraphrased closely |

## 4. Invariants enforced by the schema

1. A classical rule (`popularTradition` false or absent) has ≥ 1 source, and its family is not `popular`.
2. A popular rule has a `definition`, and its family is `popular`.
3. `review.status` of `verse-checked` or `reviewed` forbids any source with `verse: "NOT LOCATED"`.
4. `review.status = reviewed` requires `independentFixture`.
5. A located verse has a non-empty `verseSa` and `translationEn`. A `NOT LOCATED` verse has `verseSa: null`, `translationEn: null` and a non-empty `searched`.
6. `tests` is non-empty.
7. `direction` is present.
8. The first segment of `rule` equals `domain`, and its family segment equals `family` (one `if`/`then` per enumerated value).
9. `review.by` has at least one name.

**Checked by `tools/validate_provenance.py` outside the schema** (not expressible in JSON Schema 2020-12):
- `exceptions` does not contain the record's own `rule`.

**Checked in CI outside the schema:**
- Every test id resolves to a fixture.
- Every `exceptions` id resolves to a record.
- When `edition` is non-null, the verse is found at `locator` in the private e-text copy (`horoscope-private`, plan §9).
- No `note` contains more than 12 consecutive words matching a registered copyrighted translation. This is a heuristic guard; the registry is private.

## 5. Review states

| State | Meaning | Who |
|---|---|---|
| `draft` | Written; the verse may be NOT LOCATED | any agent |
| `verse-checked` | The verse is located at the locator, the Sanskrit is quoted correctly, the translation has been checked word by word, and uncertain readings are listed | an agent other than the author, plus a Sanskrit check (human when available) |
| `reviewed` | The interpretation has been checked against ≥ 1 cross-check, the independent fixture passes, and the owner has read it | independent reviewer agent + owner (plan §16.1) |

The M3 thin slice ships only `reviewed` records (plan §3 R-3). Later content follows the badge policy: a `draft` or `verse-checked` record renders with a visible "draft" badge.

## 6. Mapping from the plan §9 YAML

| Plan §9 | Schema |
|---|---|
| `rule` | `rule` |
| `source.text/edition/etext/locator` | `sources[].text/edition/etext/locator` (a list, because a rule may rest on several verses) |
| `verse_sa` | `sources[].verseSa` |
| `translation_en` | `sources[].translationEn` |
| `interpretation` | `interpretation` |
| `exceptions` | `exceptions` |
| `cross_checks` | `crossChecks` |
| `tests` | `tests` (+ `independentFixture`) |
| `review` | `review` |
| (new) | `family`, `domain`, `frames`, `direction`, `popularTradition`, `definition`, `disputes`, `normalisation`, `uncertainReadings`, `locator.scheme`, `etext.commit` |

## 7. Relation to the runtime `Provenance` / `ProvenanceRef` types

`contracts.ts` carries two related types:
- `ProvenanceRef`: `{ruleId, ruleVersion, locator, reviewStatus}`, attached to each `RuleMatch` so the report's "Why?" can show the verse.
- `Provenance`: the build metadata of a Facts or Report object (engine, SE, tzdata and content versions, profile id).

The full record above is build-time data. The web bundle ships only the fields the report displays.
