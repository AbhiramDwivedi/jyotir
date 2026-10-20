# Plan v2: Static Jyotish web platform (GitHub Pages), migrated from the Python engine

Status: revised after an external review (ChatGPT, 2026-10-19). Not approved for build.

## 1. Context
`C:\sw\horoscope` (private GitHub repo `AbhiramDwivedi/horoscope`, in sync) is a small, tested Python engine:
- pyswisseph with Moshier, Lahiri, whole-sign houses
- D1/D9, Vimshottari MD/AD, Ashtakoota, mangal dosha
- north/south chart styles, Markdown and PDF output
- 35 tests passing

**Goal.** A public website with no server, on GitHub Pages, where everyday Indian users get:
- a Kundli-style report with predictions (health, wealth, career, marriage…)
- horoscope matching
- later, marriage muhurat

The build runs in Claude cloud sessions, phase by phase. The user wants it engineered: modular, tested against independent facts, performant, explainable.

**Inputs reviewed:**
- the external RFC (`Downloads\vedic_astrology_engine_architecture_rfc.pdf`)
- the AstroSage report (`Downloads\VedicReport*.pdf`), the scope benchmark
- the v0 visual prototype (`Downloads\vedic-astrology-platform-prototype.zip`), visuals only
- two independent critiques: an internal reviewer agent and ChatGPT

## 2. Decisions taken with the user (binding unless the user revisits them)
- **Hosting.** Static only (GitHub Pages); all computation in the browser; no runtime LLM.
- **Predictions.** Deterministic rules feed pre-written paragraphs, drafted with Claude at build time and committed.
- **Authority.** Classical texts, read in the **Sanskrit originals (public domain)** with our own open translation (CC BY-SA). Copyrighted translations (Santhanam, Subrahmanya Sastri, Raman) are cross-checks only, read through legitimate lending. Pirated scans are not used.
- **Health and longevity.** Health from the classics, as tendencies. No death timing. Longevity deferred.
- **Matching.** North Indian Ashtakoota, with exceptions taken from Muhurta Chintamani. This supersedes CLAUDE.md's "no cancellations".
- **Non-classical items** (Kaal Sarp, folk mangal parihara). One precise stated definition each, shown in a section labelled "Popular tradition, not in classical texts".
- **Remedies.** Extension point only.
- **Drafts** may ship with a visible badge (user decision; see R-3 for how the first release handles this).
- **Writing.** Must read like a good traditional horoscope, not like LLM text.
- **Languages and conventions.** English first, Hindi next. North Indian conventions; South Indian as a future profile.
- **Persistence.** Share link, saved people on the device, print / Save as PDF.
- **Design.** The v0 prototype's visual language, rebuilt properly. Our scope is far larger than the prototype.

## 3. Response to the external review
A = accepted. M = accepted with modification. D = disagree, with an alternative.

| # | Concern | Verdict | Decision and reasoning |
|---|---|---|---|
| R-1 | Confirmation counting double-counts correlated indicators | **A**, reworked | The critique is right: dignity, positional strength and "strong lord" are one underlying fact, not three. **Replaced by evidence families + frame de-duplication + per-domain decision tables** (§6). I am **not** adopting a general "evidence-dependency model" (graph/Bayesian). It needs dependency strengths, which are numeric weights under another name, the thing we refused to invent. The families are classical: bhava / bhavesh / karaka (house / its lord / significator), each judged in D1-lagna, D1-Moon and the domain varga. |
| R-1b | Keep insufficient distinct from mixed | **A** | Five verdict states: favourable, challenging, mixed, **insufficient** (unknown time, or a required fact not yet computed, e.g. before Shadbala ships), not applicable. |
| R-2 | Functional benefic/malefic spec for all 12 lagnas before rules | **A** | A spec doc plus a typed table with verse refs, covering mixed lordships, yogakarakas, kendradhipati dosha, the 8th-lord exemption for Sun/Moon, and 2nd/12th lords judged by their other sign. Disputed entries are listed explicitly. It is an M0 deliverable and gates M3. |
| R-2b | Prove predictions end-to-end on a small set first | **A** | M3 is an "architecture proof": 2 domains, about 25 rules, checked against expert worked examples, before any content scaling. |
| R-3 | Unreviewed generated content at public launch | **M** | The user has decided drafts may ship with a badge, and that stands for later content. **The first public release, however, contains only the M3 thin slice, and that is fully reviewed** (verse check, independent agent review, the user's read-through), because it sets the product's credibility. Later content follows the user's badge policy. *A Jyotish/Sanskrit-literate human reviewer is still the biggest missing piece.* |
| R-4 | Accuracy criteria conflated | **A** | Four separate validation contracts (§8): astronomical accuracy, implementation fidelity, traditional fidelity, and empirical validity (explicitly **not claimed**). |
| R-5 | Verse-level provenance; licensing per edition/transcription/translation | **A** | Provenance record per rule (§9). Public audit is possible because the authority is the PD Sanskrit verse plus our own translation, both publishable. Licensing is checked separately for each e-text: GRETIL and sanskritdocuments.org terms vary, and a modern critical edition can be copyrighted even when the text isn't. |
| R-6 | Select Moshier explicitly; boundary diagnostics; per-operation tolerances | **A** | Pass `SEFLG_MOSEPH` and **assert the returned flag** shows Moshier was used; error otherwise, never a silent fallback. Each tolerance is per operation (§8). Every boundary-sensitive fact carries a `margin`: distance to the next boundary in degrees and in minutes of birth time. |
| R-7 | Uncertainty must be in the MVP; no silent DST fold | **A** | Unknown time, ± windows, boundary margins and **dasha-balance ranges** move into M2. Ambiguous or non-existent local times (DST fold/gap, war-time transitions) are **detected and the user is asked**. The `fold=0` default in `place.py:119` is replaced, and the Python oracle runs only on unambiguous fixtures. |
| R-8 | Muhurat: date selection vs time windows; sources; karana terminology | **A** | Two stages: (1) day eligibility, (2) time windows within eligible days. Each constraint has a source and its own tests. Panchang elements are tested independently before any comparison with published lists. **Correction accepted:** 11 karanas (7 movable that cycle, 4 fixed) occupy the 60 half-tithis. My earlier "60 karanas" was wrong. Muhurat moves after the first release. |
| R-9 | Privacy: fragments aren't encryption; report-only sharing; no auto-saving | **M** | Accept the disclosure and no-auto-persist parts. **Disagree that a report-only *link* is feasible.** Without a server, a link must carry the inputs (date, time, place) to recompute; carrying the full report exceeds sensible URL length. The chart itself also nearly identifies the birth moment. Decision: (a) "Share link" shows exactly which fields it contains, with a name-free option. (b) "Share report" exports the PDF/printout, which contains no recomputable inputs beyond what is printed. (c) Opening a shared link never saves the profile; saving is an explicit action. |
| R-10 | Testing: semantic E2E fixtures, mutation testing, separate categories | **M** | Semantic fixtures accepted (cancellations, contradictions, insufficient, uncertainty propagation). Mutation testing (StrykerJS) is accepted, **scoped** to dignity/functional nature, koota and exceptions, and family/decision-table logic, and run **nightly**, not per PR, because it is expensive. Required mutation score ≥ 80% on those modules. |
| R-11 | Performance targets before measurement; flaky CI runners | **A**, with one keep | Time budgets are set **after** benchmarking the WASM build (M1) and tracked as trends, not hard CI failures. **Bundle-size budgets remain hard gates**: they are deterministic, so the noisy-runner argument doesn't apply. |
| R-12 | Reduce first-release scope | **M** | The first release is core charts, dasha, matching, uncertainty, and a thin reviewed slice. **I keep basic panchang at birth (tithi, vara, nakshatra, yoga, karana) and Avakhada in the MVP.** They are cheap, every Kundli shows them, and the Ashtakoota inputs (gana, yoni, nadi) are Avakhada facts anyway. Deferred: lunar months / adhik maas, Shadbala, Ashtakavarga, extended vargas, transits and Sade Sati, muhurat. Before Shadbala exists, the strength family reports "insufficient" rather than guessing. |
| R-13 | Don't generate thousands of paragraphs early | **A** | Content scaling is gated on M3 passing plus an external review of the architecture. |
| R-14 | Licensing audit of everything | **A** | Audit in M0 and again as a release gate: code dependencies, GeoNames (CC BY 4.0), tzdata (PD), Swiss Ephemeris (AGPL), fonts (OFL), e-texts, our translations and content (CC BY-SA), generated artefacts. |
| R-15 | Keep the discipline; no unneeded complexity | **A** | |

**Where I'd push back further on the external review:**
- It treats "more rules → more influence" as a reason for a dependency model. The family structure solves this more simply: rules feed **into** a family and the family casts **one** verdict, so a family's influence no longer grows with its rule count.
- **Frame de-duplication is a correlation it missed.** If the Moon sits in the lagna sign, the lagna and Moon frames are the same frame and must count once. More generally, frames are only partly independent.

## 4. Architecture (largely unchanged)
```
packages/swe-wasm/   Official Swiss Ephemeris 2.10.03 C (tag v2.10.03) -> WASM (Emscripten, pinned), Moshier asserted.
packages/engine/     Pure TS facts: time, astro, chart, varga, dasha, panchang, match, uncertainty. No DOM.
packages/predict/    Facts -> rule matches -> families -> domain verdicts -> report model; content catalogs; provenance.
packages/web/        Next.js static export + Tailwind + shadcn/ui (visual language from v0); worker; print CSS.
packages/tzdata/     Build step: pinned IANA tables, one lazy file per zone.
reference/python/    Frozen Python engine: implementation-fidelity oracle + fixture generator.
fixtures/            Public fixtures, grouped by validation contract (§8).
docs/adr/, docs/spec/  ADRs; functional-nature spec; validation contracts; provenance schema; muhurat spec (later).
horoscope-private    Separate private repo: PD e-texts, verse notes. Family fixtures stay on the user's PC only.
```
- **Dependencies are one-way and enforced (dependency-cruiser):** `swe-wasm` ← `engine` ← `predict` ← `web`.
- **No `if (north)` branches.** Conventions live only in the profile `north-indian@1`. It holds:
  - ayanamsa, node, houses (whole-sign for judgement; Chalit for display)
  - mangal set, koota tables and exceptions
  - sunrise definition, month naming
  - Vimshottari year (365.25 days, UTC arithmetic)
  - Shadbala variant (later)

**ADRs:**
1. static + AGPL
2. self-compiled SE, Moshier asserted
3. convention profiles
4. rules-as-code / content-as-data
5. offline GeoNames
6. bundled tzdata (not `Intl`)
7. print-CSS PDF
8. no runtime LLM
9. share/profile schemas versioned
10. determinism incl. as-of date
11. **evidence families and decision tables** (new)
12. **validation contracts** (new)

## 5. Module contracts (typed; every boundary returns `Result<T, Diagnostic[]>`)
```ts
// engine — inputs
type BirthInput = { localDate: string; localTime?: string; timeAccuracy: 'exact'|{plusMinusMin:number}|'unknown';
  place: { lat: number; lon: number; tz?: string; offsetOverrideSec?: number; label?: string };
  ambiguityChoice?: 'earlier'|'later';           // required when local time falls in a fold/gap
  asOf: string;                                   // ISO date; drives current dasha/transits
  gender?: 'male'|'female'|'unspecified' };
type Resolved = { utc: string; jdUt: number; offsetSec: number; offsetSource: 'tzdb'|'override'|'lmt';
  tzdbVersion: string; warnings: Diagnostic[] };  // e.g. TZ_AMBIGUOUS, TZ_GAP, TZDATA_KNOWN_GAP (Bombay)
// engine — facts (immutable, memoised by fingerprint = hash(normalized input + versions))
type Margin = { deg: number; minutes: number };    // distance to the nearest boundary, in arc and in birth time
type Facts = { provenance: Provenance; resolved: Resolved;
  lagna?: Placement & { margin: Margin };          // absent when time is unknown -> rules see 'insufficient'
  planets: Record<Graha, Placement & { speed: number; retro: boolean; combust: boolean; dignity: Dignity; margin: Margin }>;
  vargas: Partial<Record<'D1'|'D9'|'D10', VargaChart>>;
  lordship: Record<Graha, House[]>; aspects: Aspect[]; conjunctions: Graha[][];
  dasha: { balance: { lord: Graha; years: number; range?: [number, number] }; periods: Period[] }; // range under uncertainty
  panchang: { tithi; vara; nakshatra; yoga; karana; sunrise: string };   // M2 basic only
  avakhada: Avakhada;
  strength?: { shadbala?: ...; ashtakavarga?: ... };                      // absent until M5 -> 'insufficient'
  uncertainty?: { window: [string, string]; changes: BoundaryEvent[] } }; // what changes inside the window, and when
// predict
type RuleMatch = { ruleId: string; ruleVersion: string; family: FamilyId; frame: 'lagna'|'moon'|'D9'|'D10';
  direction: 'supports'|'afflicts'|'modifies'; exceptionOf?: string; facts: FactRef[]; provenance: ProvenanceRef };
type FamilyVerdict = { family: FamilyId; frame: Frame; state: 'favourable'|'challenging'|'mixed'|'insufficient'|'n/a';
  because: RuleMatch[]; overriddenBy?: RuleMatch[] };
type DomainVerdict = { domain: Domain; state: 'favourable'|'challenging'|'mixed'|'insufficient';
  decisionRow: string;                            // which decision-table row fired (auditable)
  families: FamilyVerdict[]; timing: TimingWindow[]; certainty: 'stable'|'time-sensitive' };
type Report = { domains: DomainVerdict[]; popular: RuleMatch[]; provenance: Provenance; contentVersion: string };
// web consumes Facts + Report + content catalogs only.
```

## 6. Prediction method v2: evidence families + decision tables (ADR 11)
1. **Rules produce matches, not votes.** Each rule declares the **family** it informs:
   - `bhava` (the house: occupants, aspects to it)
   - `bhavesh` (its lord: placement, dignity, combustion, retrogression, functional nature)
   - `karaka` (natural significator: Venus for marriage, Jupiter for children, Sun for father…)
   - `yoga` (named combinations involving the domain)
   - `strength` (Shadbala, Ashtakavarga; M5+)
2. **Families cast one verdict per frame.** Inside a family, matches are combined by an explicit precedence order, not by counting:
   - cancellation/exception > dignity > placement > aspect
   - e.g. neecha bhanga overrides debilitation; a combust planet's own-sign dignity is reported "modified", not "supports"
   - Two independent same-precedence findings pointing opposite ways give `mixed`.
3. **Frames are de-duplicated:**
   - If the Moon's sign is the lagna sign, the Moon frame merges into lagna.
   - If a planet's D9 sign equals its D1 sign (vargottama), that counts as one finding marked "vargottama", not two.
4. **Domain verdict = decision table** over the family verdicts. The tables are written per domain in the spec, reviewed, and cite the classical principle for their structure.
   - Example (marriage):
     - bhava, bhavesh and karaka all favourable in lagna and D9 not challenging → `favourable`
     - any two challenging and D9 challenging → `challenging`
     - otherwise `mixed`
     - a needed family `insufficient` → `insufficient`
   - Each row is a named, testable case, and the report shows which row fired.
   - No numeric weights anywhere. Thresholds that the classics themselves define (Shadbala minimum per planet, SAV 28) are used only inside the `strength` family.
5. **Timing.** Dasha lords activate the domains of the houses they own and occupy; the direction comes from functional nature (and Ishta/Kashta once Shadbala exists). Transits come after the MVP.
6. **Output.** For each domain: a state paragraph, the family findings with "Why?", and contradictions shown, never averaged. "Popular tradition" findings stay outside the decision tables.
7. **Functional nature spec (M0).** For each of the 12 lagnas: the lords of 1–12, functional benefic/malefic/neutral, yogakaraka, special cases, verse references, and disputed entries with the choice we made.

## 7. Uncertainty (MVP)
- **Unknown time:**
  - The lagna, houses, Chalit and D9/D10 lagna are absent, so the dependent families are `insufficient`.
  - Moon-based facts are evaluated across the whole day. If the Moon changes nakshatra or sign, those facts (dasha lord, Avakhada, every koota) become **two-valued** and the report shows both.
  - Noon is never assumed.
- **± window:** sample the endpoints and **bisect every boundary crossing** (lagna, Moon nakshatra/pada, D9 signs) to give `BoundaryEvent`s with exact local times. The dasha-balance range is always shown (the Moon moves about 0.5°/h, so the balance changes even inside one nakshatra).
- **Exact time:** still show boundary margins. Facts whose margin is under 5 minutes of birth time are flagged "time-sensitive".
- **DST fold/gap and war-time transitions:** detected; the user picks.

## 8. Validation contracts (ADR 12): four kinds, never mixed
| Contract | Question | Reference | Tolerance |
|---|---|---|---|
| **V1 Astronomical accuracy** | Are positions right? | Independent: JPL Horizons spot values, published Lahiri ayanamsa tables, published sunrise and tithi tables | Per operation: planets ≤ 1″ (Moshier spec); Moon ≤ 5″; ayanamsa ≤ 1″ vs published Lahiri; sunrise ≤ 1 min vs a stated reference definition; ingress ≤ 5 min |
| **V2 Implementation fidelity** | Does the TS port reproduce the Python engine? | `reference/python` (pyswisseph pinned to the same SE version; versions asserted) | Longitudes and latitudes ≤ 1e-9° (true node ≤ 1e-7°; speeds ≤ 1e-6°/day, because MSVC vs musl libm last-bit differences are amplified by numerical differentiation; measured in M1a); discrete facts (signs, nakshatras, koota scores, dasha dates) exact. Ported features only; never counted as correctness evidence. |
| **V3 Traditional fidelity** | Do we apply the classical rules the way the texts and recognised experts do? | Textbook tables; worked examples in the classics; Raman's analyses (as structured facts) | Discrete: the expert-named factors appear, with the same direction; koota and dignity tables exact |
| **V4 Empirical validity** | Do predictions come true? | n/a | **Not claimed.** Exploratory life-events notes (Astro-Databank AA) are reported, never gated. The disclaimer cites Narlikar et al. 2009. |

## 9. Sources and provenance (per rule)
```yaml
rule: marriage.bhavesh.7th-lord-in-dusthana@1
source: { text: "Brihat Parashara Hora Shastra", edition: "<PD printed edition id, year>", etext: "<GRETIL/sdo URL + licence>", locator: "adhyaya.shloka" }
verse_sa: "<Sanskrit, PD>"
translation_en: "<our translation, CC BY-SA>"
interpretation: "<how the verse becomes logic, incl. what we chose where it is ambiguous>"
exceptions: [ruleIds]
cross_checks: [{ work: "Santhanam 1984", locator: "vol/page", agrees: true, note: "facts only" }]
tests: [fixtureIds]
review: { status: draft|verse-checked|reviewed, by: [...], date }
```
- CI checks the shape and that tests exist. A verse locator is checked against the e-text in `horoscope-private`.
- The public repo carries everything above. Copyrighted cross-checks appear only as locator plus agrees/disagrees.

## 10. Privacy
- No analytics or telemetry; no network calls except our own static assets.
- **Share link:** a versioned `#v1:` fragment. Before copying, the user sees exactly which fields go in it, with a name-free option, and the note "links reveal birth date, time and place".
- **Share report:** the PDF export.
- **Shared links never auto-save.** Saving people is opt-in, with JSON export/import and delete.

## 11. Testing
- **V1–V4 fixtures**, as in §8.
- **Property and metamorphic tests:**
  - dasha partitions; Vimshottari = 120 years
  - the 11 karanas cover the 60 half-tithis
  - the timezone representation of the same instant doesn't change facts; locale and style don't change facts; share round trip gives identical facts
- **Rule fixtures:** positive, negative, boundary. At least one fixture per rule is written independently (from the verse or a worked example, by a separate agent that doesn't see the rule code).
- **Semantic E2E fixtures:** whole-chart cases asserting domain states and decision rows. They cover a cancellation, a contradiction (`mixed`), `insufficient` (unknown time), frame de-duplication, vargottama, and a two-valued Moon.
- **Mutation testing:** StrykerJS, nightly, on dignity, functional nature, koota and exceptions, family precedence and decision tables; score ≥ 80%.
- **Playwright:** Chromium, WebKit, Firefox; Android print check.
- **Content lint:** ids, placeholders, sources, banned LLM-style patterns. Human read-through of about 10 reports per content milestone.

## 12. Performance
- **M1:** benchmark the WASM build on a pinned reference device profile (local throttled Chrome, plus one real mid-range Android) and record a baseline. Then set time objectives, tracked as trends in CI with no hard failures.
- **Hard gates** (deterministic): initial JS ≤ 250 KB gz; WASM ≤ 300 KB gz, lazy; tz files and place shards lazy.
- Facts are memoised per fingerprint; heavy work runs in a Web Worker.

## 13. Milestones and acceptance criteria
| M | Scope | Acceptance |
|---|---|---|
| **M0 Foundations & specs** | Cloud smoke test (remote agents, pnpm, emsdk, network, push); git history audit; licence audit v1; move Python to `reference/python`, pin pyswisseph's SE version; pnpm workspace + CI skeleton; ADR stubs; **specs: functional nature (12 lagnas), validation contracts, provenance schema, Facts/Report contracts, decision-table format**; CLAUDE.md update | Specs reviewed by an independent agent and by the user; CI green; environment risks resolved |
| **M1 Ephemeris & time** | swe-wasm with Moshier asserted; astro module; bundled tzdata; DST fold/gap detection; known-gap warnings; margins; benchmark baseline | V1 tolerances met on reference points; V2 positions ≤ 1e-9° (true node / speeds per §8); ambiguity fixtures pass |
| **M2 Core facts** | chart, D9, D10, Vimshottari MD/AD/PD (UTC), basic panchang, Avakhada, Ashtakoota + Muhurta Chintamani exceptions, mangal (classical vs popular), **uncertainty (unknown time, windows, dasha range, two-valued Moon)** | V2 exact on discrete facts; V3 textbook tables; properties; uncertainty fixtures |
| **M3 Prediction architecture proof** | Facts→families→decision tables for **marriage** and **personality (lagna/Moon)**, plus one dasha-period reading; about 25 rules with full provenance; STYLE.md + lint | Semantic fixtures pass; V3 against ≥ 5 expert worked examples; mutation ≥ 80%; **external review of the architecture before any content scaling** |
| **M4 Web MVP (first public release)** | Next.js static UI on the v0 visual language (font sizes fixed, tokens, no analytics); form with accuracy/ambiguity/override; report (predictions first, charts appendix); matching report; share/privacy; saved people; print; service worker; i18n scaffold | E2E on 3 engines; licence audit passes; history audit clean; thin slice reviewed; repo made public (user decision) |
| **M5** | Strength: Shadbala (variant ADR), Ashtakavarga; the `strength` family goes live | V3 BAV/SAV invariants; worked example within per-component tolerance |
| **M6+** | Content by domain (career, wealth, health, children, education…); extended vargas; transits + Sade Sati; yogas; Hindi | Each: V3 fixtures, provenance complete, lint, human pass |
| **M7** | Full panchang (lunar months, adhik maas); **muhurat**: stage 1 day eligibility, stage 2 time windows, every constraint sourced | Panchang V1 against published tables first; then precision/recall vs two published lists, every difference explained |
| Later | Remedies, longevity, Varshphal, South Indian profile, KP, Lal Kitab, optional BYO-key AI | |

## 14. Execution on Claude cloud
- This session coordinates. Each milestone leg runs as a cloud agent (`isolation: "remote"`, `model` set explicitly) on its own branch.
- Before merging: an independent reviewer agent, then CI green. Each leg ends with a handoff note.
- The first step is the M0 smoke leg.
- Family PDFs never leave the user's PC. PD texts and verse notes live in the private `horoscope-private` repo.

## 15. Remaining risks
- **No qualified human reviewer yet** (Jyotish and Sanskrit). This is the largest quality risk, and decision tables encode judgement that needs such review.
- **Decision tables are our structuring of classical principles.** They are less arbitrary than weights but still editorial. They are shown and versioned for that reason.
- **Software and panchang disagreements** (sunrise, Shadbala variants). Mitigated by recording the chosen variant in the profile and ADRs.
- **Sanskrit reading errors.** Mitigated by cross-checks, the review states and flagged verses.
- **Cloud environment** (network, emsdk).
- **Billing** for cloud runs.

## 16. Decisions closed (user, 2026-10-19: "go with recommendations")
1. The user's own read-through, plus a verse check and an independent agent review, is the M4 review bar.
2. D10 is in M2; D7 comes with the children domain.
3. The repo goes public, as the user authorised, once the history audit is clean (done: only public-figure data). Commit author email exposure is noted separately.
4. Working name "jyotir" (placeholder, easy to change).
5. Basic panchang and Avakhada stay in the MVP.

**CI constraint (user has no GitHub Actions credits).**
- The gate is `pnpm verify` (+ `uv run pytest` in `reference/python`), run by every agent and by the coordinator before merge.
- No GitHub Actions while the repo is private.
- Once public: at most one minimal workflow (verify + deploy). Actions minutes are free for public repos on standard runners. Alternatively, Pages "deploy from branch" with the built site pushed to `gh-pages`.
- No browser matrix, nightly mutation runs or Lighthouse in Actions; those run in agent sessions.

## 17. Assumptions to verify before implementation
- [ ] Remote cloud agents are available on this account; the sandbox can install pnpm and emsdk and reach GitHub, archive.org, GeoNames and GRETIL.
- [ ] pyswisseph can be pinned to the same SE C version as the WASM build (otherwise V2 tolerances must loosen).
- [ ] An SE WASM build exposes `calc_ut` with `SEFLG_MOSEPH`, `houses_ex` ('W','S'), `get_ayanamsa_ex_ut`, `rise_trans`, and `solcross_ut` with sidereal flags in 2.10.03. (Verified in M1a.)
- [ ] Next.js 16 `output: 'export'` works with our routing (fragment payload, `404.html` redirect) and base path.
- [ ] GRETIL / sanskritdocuments.org licences permit our use; PD status of the specific printed editions we cite.
- [ ] tzdata indeed lacks Bombay Time (one inference above was medium confidence).
- [ ] Astro-Databank terms allow using AA birth data in public fixtures.
- [ ] GeoNames `cities1000` shard sizes after trimming fit the lazy-loading budget.
- [x] The sunrise definition used by the target North Indian panchang (disc centre vs upper limb, with or without refraction). **Verified (M2bc-fixes, 2026-10-20):** upper limb + standard refraction, sea level, matches drikpanchang (Delhi, 3 days: sunrise within 0.6 min, tithi/nakshatra/yoga/karana ends within 1.1 min) and USNO (rise/set within 0.5 min); `fixtures/v1/panchang-drik.json`.

## 18. Verification
- `pnpm -r test` runs the V1–V3, property, rule, semantic, lint, and nightly mutation tests. `pnpm --filter web e2e` runs on 3 engines. `uv run pytest -q` stays green in `reference/python`.
- Live-site checks:
  - Nehru chart: Cancer lagna, Moon in Cancer.
  - Kolkata 1943 uses +06:30; Bombay 1950 shows the warning; a DST-fold time asks the user to choose.
  - An unknown-time chart shows `insufficient` with no lagna.
  - The share link shows its disclosure and doesn't auto-save; print works on Android.
- Locally only: the family AstroSage reports, field-level differences reviewed against recorded explanations.
