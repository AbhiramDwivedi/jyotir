# Handoff: M0b specs (branch `m0b/specs`)

Date: 2026-10-20. Scheduled cloud run. Scope: the M0 specification deliverables of plan §13. Only `docs/spec/` and this file were written; nothing else in the repo was touched.

## 1. What was produced

| # | Deliverable | File(s) | Status |
|---|---|---|---|
| 1 | E-text sources inventory | `docs/spec/sources.md` | Done, but **partial**: 3 of 7 texts have an accessible e-text; most host terms are NOT VERIFIED (network) |
| 2 | Functional nature, 12 lagnas | `docs/spec/functional-nature.md`, `functional-nature.json`, `tools/gen_functional_nature.py` | Done (draft). Grounded in BPHS ch. 34 with **45/45 verses located**. Phaladīpikā corroboration NOT LOCATED |
| 3 | Validation contracts V1–V4 | `docs/spec/validation-contracts.md` | Done (draft). Tolerances per operation; Moshier precision, Lahiri variants and mean-node error cited from the SE docs |
| 4 | Provenance record + JSON Schema 2020-12 | `docs/spec/provenance.md`, `provenance.schema.json`, `examples/…json`, `tools/validate_provenance.py` | Done. The schema passes the 2020-12 meta-schema check, the example validates, and 7 negative cases are rejected (jsonschema 4.26.0) |
| 5 | TypeScript contracts | `docs/spec/contracts.ts` | Done. `tsc 5.6.3 --strict --noEmit` passes; all 156 properties are `readonly` |
| 6 | Evidence families + decision tables | `docs/spec/decision-tables.md` | Done (draft). Marriage and personality tables, 6 worked examples. Every row cites a located verse or says "editorial" |
| 7 | Licence audit v1 | `docs/spec/licence-audit.md` | Done (draft). 18 components; GeoNames, Astro-Databank and 4 e-text sources NOT VERIFIED |
| 8 | This handoff | `docs/handoff/M0b.md` | Done |

Re-run checks:
```
python3 docs/spec/tools/gen_functional_nature.py docs/spec/functional-nature.json   # regenerates; diff must be empty
uv run --no-project --with jsonschema python docs/spec/tools/validate_provenance.py docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json
npx -p typescript@5.6.3 tsc --noEmit --strict docs/spec/contracts.ts
```

## 2. Verse accounting

**Located (verse text read in a source fetched this session): 69.**

| Source | Count | Verses |
|---|---|---|
| BPHS (`sanskrit/raw_etexts@1ee0342b`, e-text numbering) | 64 | 34.1–45 (45); 11.2, 11.8, 11.14, 11.15, 11.16; 12.1, 12.2, 12.3, 12.4, 12.5, 12.11; 18.1, 18.2, 18.4, 18.5, 18.16, 18.18; 32.23, 32.34 |
| Bṛhajjātaka (GRETIL `brhajj_u.htm` via `wujastyk/GRETIL-mirror@0baf718`) | 5 | 1.13, 1.14, 2.1, 2.5, 20.10 |

**NOT LOCATED: 5 specific verse searches, plus 4 whole texts with no accessible e-text.**

Specific verse searches:
1. Phaladīpikā verses on functional nature by lordship
2. Laghu Pārāśarī functional-nature verses
3. A neecha-bhanga verse (absent from the BPHS e-text; other texts not reachable)
4. The spouse kāraka for a female native: BPHS 32.20 `शुक्रात् पतिः` exists in the e-text, but its reading and scope are uncertain, so it is treated as NOT LOCATED
5. A verse on how combustion interacts with own-sign dignity (only "combustion afflicts" is located: 12.2, 18.5)

Whole texts: Phaladīpikā, Sārāvalī, Jātaka Pārijāta and Uttara Kālāmṛta. No e-text is reachable from this environment. Muhūrta Cintāmaṇi is located (complete text) but no verse from it is cited yet.

## 3. Uncertain items (marked in the files)

- **The BPHS e-text has no stated edition and no licence.** Its verse numbers may not match Santhanam or the 1905 print. It also has systematic encoding garbling, which I normalised and documented.
- **Uncertain readings:**
  - 34.4 "viśeṣasukham"
  - 34.5 the strength order
  - 34.6 an elliptical consequent
  - 34.19 "śubhasahāyavān"
  - 34.21 the first half
  - 34.26 "mukha-" emended to "mukhya-"
  - 34.41 "jñejaḥ" read as "jñeyaḥ", and where "bṛhaspatiḥ" belongs
  - 34.43 a trailing "ca mahīsutaḥ"
  - 11.14 the avasthā names
- **Twenty-two disputed functional-nature entries** (`functional-nature.md` §6), including derived classes where the lagna verse is silent.
- **Editorial choices in the decision tables:**
  - aspect ranks below placement (OQ-DT-1)
  - the combustion encoding (OQ-DT-2)
  - MAR-05 and PER-04
- **Tolerances.** V1-TNODE (≤ 2′) is provisional until M1 measures it. V1-SR depends on an unconfirmed sunrise definition (plan §17).
- **Narlikar et al. 2009.** The bibliographic details were not verified.

## 4. Decisions needed from the owner

| Id | Decision | Options / recommendation |
|---|---|---|
| **OD-1** | **The Swiss Ephemeris docs (`doc/swisseph.htm` @4daf766) say Moshier "is deprecated … will be removed in the next major release."** ADR 2 asserts Moshier | Recommend: pin SE 2.10.03 (Moshier present), keep the assertion, and record a revisit trigger at SE 3.x. Alternative: compressed `.se1` files (more accurate, but data files and bundle weight) |
| **OD-2** | Network access for the next run. GRETIL, sanskritdocuments.org, archive.org, Wikisource, wisdomlib, astro.com and geonames.org were unreachable | Allow these hosts in the cloud environment's network settings (environment menu → Edit → Network access, Allowed domains). Then re-run items 1 and 7, and search for Phaladīpikā and the other texts |
| **OD-3** | When BPHS 34 contradicts common modern teaching, should the verse win? Cases: Taurus Venus called papa; Capricorn Moon papa; lagna lords "sama" for Libra, Scorpio and Sagittarius | Recommend: the verse wins, the dispute is shown in the "Why?" panel, and a qualified human reviewer revisits it |
| **OD-4** | GRETIL Bṛhajjātaka is CC BY-NC-SA 4.0 | Recommend: quote PD verses with attribution, never commit GRETIL files publicly, and email GRETIL to confirm (OQ-L2) |
| **OD-5** | Spouse kāraka for female natives (OQ-DT-3) | Interim: Venus for both, with an explicit note |
| **OD-6** | Lahiri variant | Keep `SE_SIDM_LAHIRI` (1, IAE 1985 definition) per CLAUDE.md. V1 references must use the matching IAE definition |
| **OD-7** | Keep the māraka flags in `functional-nature.json`? | Recommend keeping them as data, unused by any domain while "no death timing" holds |

## 5. Suggested next steps for M3

1. **Independent review of these specs** (M0 acceptance): an agent that did not write them, then the owner. Priorities: the functional-nature JSON against the BPHS 34 table, and the decision-table rows.
2. **Run again with the network opened (OD-2)**:
   - find Phaladīpikā and Laghu Pārāśarī; cross-check functional nature
   - tie BPHS locators to a PD printed edition (e.g. the 1905 Venkateśvara print, if a scan exists)
   - verify every site's terms line
3. **Write the ~25 M3 rules as provenance records**, starting from the verses already located:
   - marriage: 18.1, 18.2, 18.4, 18.5, 18.16, 18.18, 32.23, 32.34, 11.14–16; BJ 20.10
   - personality: 12.1–5, 12.11; BJ 2.1, 2.5
   - dasha reading: BPHS 34 functional nature

   Each record needs an independent fixture written from the verse.
4. **Implement the precedence algorithm and the §3 frame merge** as pure functions, with mutation testing (≥ 80%) before any content.
5. **Semantic fixtures** from `decision-tables.md` §8, plus ≥ 5 expert worked examples (V3-EXP), structured as facts.
6. **Resolve OQ-DT-1 … OQ-DT-5**, then bump both tables to `@0.2.0`.
7. **Panchang karana invariant test** (11 over 60) as soon as M2 lands. The types are already in `contracts.ts`.
