# Validation contracts V1–V4 (spec v1.0.0-draft, ADR 12)

Status: **draft, M0b**. This refines plan §8. There are four contracts, and they are **never mixed**. A fixture belongs to exactly one contract (`fixtures/<V1|V2|V3|V4>/…`). A pass under one contract never counts as evidence under another; in particular, V2 agreement with the Python oracle is **not** correctness evidence.

## 0. Facts that changed or sharpened plan §8

All of these were found in the Swiss Ephemeris documentation in its official GitHub repository, https://github.com/aloistr/swisseph at commit `4daf766ab1dec2316a65fcb5f5149e52b4cd9027`, file `doc/swisseph.htm`, fetched 2026-10-20. That repository's `sweph.h` declares `SE_VERSION "2.10.03"`.

1. **Moshier precision as documented** (§ "The Moshier Ephemeris"): "Its deviation from JPL is below 1 arc second with the planets and a few arc seconds with the Moon."
   - So the plan's "planets ≤ 1″ (Moshier spec)" is correct, but only **relative to JPL DE404**, not to the newest DE.
   - The Moon tolerance must be "a few arc seconds"; the plan's 5″ fits.
2. **Moshier is deprecated.** The same section says: "Note: The Moshier ephemeris is deprecated as part of Swiss Ephemeris. It wil be removed in the the next major release." (typos in the original).
   - This puts ADR 2 at risk (Moshier asserted, no data files).
   - It is an owner decision: see `docs/handoff/M0b.md`, decision **OD-1**.
3. **"Lahiri" is ambiguous** (§2.8.5 and the IAE appendix). Swiss Ephemeris has:
   - `SE_SIDM_LAHIRI` (1): "according to IAE 1985", 23°15′00.658″ on 21 March 1956, 0:00 TDT
   - `SE_SIDM_LAHIRI_ICRC` (46): "according to ICRC, and pre-1985 IAE and IENA", 23°15′00.0″
   - `SE_SIDM_LAHIRI_1940` (43) and `SE_SIDM_LAHIRI_VP285` (44)

   The documentation says that reproducing the IAE 2019 *true* ayanamsha needs the 0.658″ value taken as true, plus IAU1976 precession and Wahr 1980 nutation (`-sidbit8192`, "only a test option"). So V1's ayanamsha reference must name **which** published Lahiri. Our profile stays `SE_SIDM_LAHIRI` (1), per CLAUDE.md.
4. **The mean node** is computed from Moshier's lunar routine, with a stated deviation from ELP2000-85 "below 20 arc seconds for the whole period" (§ mean node and apogee). Our Rāhu is the mean node by default, so its V1 tolerance comes from this statement.

## 1. V1: Astronomical accuracy

**Question:** are the computed positions and times right, judged against independent astronomical references?

**Rule:** a reference must be **independent** of Swiss Ephemeris. JPL Horizons, a printed almanac, IAE or a published panchang qualify. Another program that embeds Swiss Ephemeris does not.

| Op id | Operation | Reference (independent) | Tolerance | Notes |
|---|---|---|---|---|
| V1-PL | Geocentric apparent **tropical** ecliptic longitude, Sun…Saturn, 1800–2100 | JPL Horizons (`EPHEM_TYPE=OBSERVER`, apparent, ecliptic of date). Record the DE version per fixture | **≤ 1″** | Compared tropically, so the ayanamsha is not involved. Above 1″ the fixture fails, unless the gap is plainly a DE404 vs DE44x difference, which must be documented |
| V1-MO | Moon, same | JPL Horizons | **≤ 5″** | The SE docs say "a few arc seconds" |
| V1-SPD | Daily speed (retrogression flag) | JPL Horizons (rate) | sign exact; magnitude ≤ 1% | Only the sign feeds the `retro` fact. Station days (|speed| < 1′/day) are tagged boundary-sensitive |
| V1-AY | Lahiri ayanamsha, **true** (with nutation, relative to the true equinox of date) | IAE tables of the stated year, for the `SE_SIDM_LAHIRI` definition. A fixture records the IAE year and page | **≤ 1″** for the definition-consistent value | **SE mode:** `swe_set_sid_mode(SE_SIDM_LAHIRI /* 1 */, 0, 0)` (as in `reference/python`: `swe.set_sid_mode(swe.SIDM_LAHIRI)`), flags `SEFLG_SIDEREAL \| SEFLG_MOSEPH`, default precession/nutation models of SE 2.10.03 (no `-sidbit8192`). The SE docs (§0.3) say the IAE 1985 value 23°15′00.658″ is a **true** ayanamsha, so the IAE true-ayanamsha tables are the reference. The SE docs add that reproducing IAE 2019 exactly needs the IAU1976/Wahr 1980 test option, so the 1″ tolerance is **provisional, TBD-after-M1** (M1 measures the default-model gap). A **mean** (nutation-free) Lahiri comparison is **TBD-after-M1**: the SE call that returns it was not confirmed from the docs in this session. Comparing a 1985-definition value with a pre-1985 table is invalid |
| V1-NODE | Mean node (Rāhu) longitude | Meeus *Astronomical Algorithms* mean-node polynomial, or JPL/ELP-derived mean node | **≤ 20″** | From the SE statement in §0.4 |
| V1-TNODE | True node (`--true-node`) | JPL-derived osculating node | **≤ 2′** **[uncertain]** | The SE docs report "JPL-derived node – Moshier-derived node ~ 70 arc seconds". The tolerance is provisional until M1 measures it |
| V1-ASC | Ascendant (sidereal), given UT, latitude, longitude | Independent: ascendant formula from sidereal time (Meeus ch. 13 + IAU 2006 GMST), using the V1-AY ayanamsha | **≤ 5″** | Tests the house routine and sidereal time, not the ephemeris |
| V1-SR | Sunrise / sunset | A published table with a **stated definition**. Default definition: upper limb, standard refraction 34′, sea level, no topographic horizon; it becomes a profile field | **≤ 1 min** | Plan §17 open item: the North-Indian panchang definition is not yet confirmed. Fixtures record the definition |
| V1-ING | Sign ingress time (sidereal) of Sun and Moon; nakshatra entry of the Moon | Derived from V1-PL/V1-MO references by root finding on the reference series | **≤ 5 min** for the Sun, **≤ 1 min** for the Moon | The Moon moves ~0.5′ of arc per minute, so 5″ of arc ≈ 10 s of time. 1 min is a generous bound |
| V1-TITHI | Tithi end time | Published panchang that states its ayanamsha-free method (tithi is tropical/sidereal invariant) **and** its location | **≤ 2 min** | Elongation error ≈ Moon error, so 5″ ≈ 10 s; the bound absorbs the published table's rounding |
| V1-YOGA | Yoga end time | Same | **≤ 5 min** | Depends on the ayanamsha (sidereal sum) |
| V1-KAR | Karana sequence | Arithmetic over V1-TITHI | **exact** | Invariant: **11 karanas over 60 half-tithis**. Bava…Vishti cycle 8 times over half-tithis 2–57; Shakuni, Chatushpada, Naga, Kimstughna are fixed at 58, 59, 60, 1 |
| V1-TZ | UTC offset of a civil time | IANA tzdata at the pinned version, plus published historical sources for known gaps | **exact** (seconds) | Bombay Time is a known tzdata gap → `TZDATA_KNOWN_GAP`, not a V1 failure |
| V1-JD | Calendar → JD (UT) | Meeus ch. 7 algorithm | ≤ 1e-9 day | |

**Fixture shape:** each record carries `input`, `reference {source, url|citation, retrieved, defs}`, `expected`, `tolerance`, `opId`. A tolerance can be tightened only by commit and loosened only by an ADR.

**Test dates.** Spread across 1900–2050 at least, plus one each at 1800 and 2100. Include:
- a Moon near perigee (fastest)
- a retrograde station
- one fixture per V1-SR latitude band: 8°N, 23°N, 31°N, plus one 60°N stress case

## 2. V2: Implementation fidelity

**Question:** does the TypeScript/WASM port reproduce the frozen Python engine for the features both implement?

| Op id | Item | Oracle | Tolerance |
|---|---|---|---|
| V2-LON | Planet, node and ascendant sidereal longitudes | `reference/python` (pyswisseph pinned to SE 2.10.03; versions asserted at start-up and written into each fixture) | **≤ 1e-9°** |
| V2-SPD | Speeds | same | ≤ 1e-9°/day |
| V2-DISC | Discrete facts: sign, house, nakshatra, pada, D9 sign, D10 sign, dignity label, koota scores (each koota and total), mangal dosha flags, Vimshottari MD/AD/PD **dates** | same | **exact**. Dates are compared as ISO UTC strings at a stated resolution of 1 second |
| V2-DASHA | Dasha balance at birth | same | ≤ 1e-9 years |
| V2-TZ | Resolved UTC for unambiguous fixtures | same | exact |

Rules:
- **Unambiguous fixtures only.** The Python `fold=0` default (plan §3 R-7) means the oracle must not see DST fold/gap times; the generator rejects them.
- **Version assertion.** Each V2 fixture stores:
  - `seVersion`: from `swe.version` (Python) and `swe_version()` (WASM)
  - `ephemerisFlagReturned`: must include `SEFLG_MOSEPH` (4); otherwise `MOSHIER_NOT_USED`
  - `ayanamsaMode = 1`
  - `nodeMode`

  A mismatch is a hard failure, not a tolerance question.
- **Ported features only.** A feature that has no Python equivalent has no V2 fixtures. Examples: D10, uncertainty windows.
- If the SE versions cannot be matched (plan §17), V2-LON loosens to ≤ 1e-6° **by ADR only**, and the discrete facts stay exact.

## 3. V3: Traditional fidelity

**Question:** do we apply the classical rules the way the texts and recognised experts do?

| Op id | Item | Reference | Tolerance |
|---|---|---|---|
| V3-TAB | Static tables: sign lords, exaltation/debilitation signs and degrees, moolatrikona ranges, natural friendships, nakshatra lords, gana/yoni/nadi/varna/vashya tables, koota point tables | The classical verse where located (e.g. exaltation degrees: Bṛhajjātaka 1.13, located in GRETIL `brhajj_u.htm`), else a textbook table, cited by locator | **exact** |
| V3-FN | Functional nature per lagna | `functional-nature.json` ⇐ BPHS 34 | **exact** for entries with `classSource: "verse"` (class) and `marakaSource: "verse"` (flag); derived classes are tested against their rule ids G1–G9 and the exclusive clauses (`functional-nature.md` §3.1); `adi-rule` flags against §3.2 |
| V3-KOOTA | Ashtakoota totals for published worked examples, including Muhūrta Cintāmaṇi exceptions | Worked examples in textbooks, structured as facts (no prose copied) | exact score per koota; exceptions named |
| V3-RULE | Each prediction rule | Its provenance record (`provenance.md`): positive, negative and boundary fixtures; at least one written independently from the verse | rule fires iff the fixture says so |
| V3-EXP | Expert worked examples (M3: ≥ 5) | Published chart analyses (e.g. Raman), structured as **facts only**: the factors named and their direction | **every expert-named factor appears with the same direction.** Extra factors we find are allowed but listed. A missing or opposite factor fails |
| V3-SEM | Semantic E2E fixtures (plan §11): cancellation, contradiction→mixed, unknown time→insufficient, frame de-duplication, vargottama, segmented Moon, all-silent→no-indication, one-sided→leans-* | `decision-tables.md` worked examples | exact domain state and decision-row id |

Rules:
- A V3 reference is a text or an expert, never our own engine's output (CLAUDE.md: "Tests check against independent facts").
- Copyrighted expert analyses enter only as locator plus extracted facts (plan §9).
- **Disputed** entries (e.g. `functional-nature.md` §6) have V3 fixtures that pin **our documented choice** and cite the dispute id. When the choice changes, the fixture and the dispute record change in the same commit.

## 4. V4: Empirical validity (NOT CLAIMED)

**Question:** do predictions come true?

**Contract:** none. The site makes **no empirical claim**.

- **Exploratory notes only.** Astro-Databank AA-rated public figures may be used for notes. They are never gated, never reported as accuracy, and never used to tune rules. Using Astro-Databank data in *public* fixtures is blocked until its terms are verified: OQ-L5 in `licence-audit.md`. The astro.com terms page could not be reached in this session.
- **Disclaimer.** The site disclaimer cites the controlled test by Narlikar et al. (2009). **The bibliographic details were NOT VERIFIED in this session**: verify the journal, volume and pages before publishing the citation.
- **CI.** No V4 test may exist in `pnpm verify`.

## 5. Boundary sensitivity (applies to V1–V3 fixtures)

- Every discrete fact carries a `Margin {deg, minutes}` (`contracts.ts`).
- A fixture whose fact has `margin.minutes < 5` is tagged `time-sensitive`. It is valid, but it is excluded from V2 "exact" sets when the two implementations straddle the boundary within tolerance. That situation has to be explained in the fixture, not silently skipped.

## 6. Ownership and gates

| Contract | Runs in | Gate |
|---|---|---|
| V1 | `pnpm verify` (engine) | M1 acceptance; per-fixture fail |
| V2 | `pnpm verify` + `uv run pytest` in `reference/python` | M1/M2 acceptance |
| V3 | `pnpm verify` (engine, predict) | M2/M3 acceptance; mutation ≥ 80% on the modules named in plan §11 (agent sessions, not Actions) |
| V4 | none | none |
