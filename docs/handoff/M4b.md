# M4b handoff: readings in the web report (`packages/web`)

Date: 2026-10-20. Branch `m4b/readings-ui` from `origin/main` @478ac3b. Touched outside
`packages/web`: `packages/predict/src/api.ts` (append-only block, see §2) and this file. No predict
rules, content or provenance changed; issues noticed while wiring are in §7.

`pnpm verify` passes: format, lint, typecheck, dependency-cruiser, vitest **54 files, 2020 tests**
(16 new in `packages/web`: 10 readings component tests, 6 model tests incl. one family-split test),
web build + bundle budget, pytest 35. `pnpm --filter @jyotir/web e2e` (Chromium, Playwright 1.56.1):
**23/23 pass** (6 new readings tests; smoke and compatibility tests extended), 32.5 s.

## 1. Features

| #   | Feature                    | Where                                                                                       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Worker builds the readings | `worker/reading.ts`, `worker/engine.worker.ts`, `lib/engine-client.ts`                      | After `facts()`, the worker calls `buildReport(facts, NORTH_INDIAN_V1, 'en', {asOf, gender})` (both from the `BirthInput`) and posts the structured `AssembledReport` plus the glossary entries its text uses (`reading: {ok, report, glossary}`), never pre-rendered text. A report failure (Result not ok, or a throw) becomes `reading: {ok: false, error}`; the chart still shows with "The readings could not be prepared". `EngineClient.compute()` returns `{result, reading}`; `facts()` is the same memoised computation. The worker stays the only place that runs the engine and the rules.                                                                                                                                                                                                                                                   |
| 2   | Report order (plan §2)     | `components/report/report-view.tsx`, `components/readings/readings.tsx`                     | Header, notices, then **Your readings**: the disclaimer, one card per domain (Marriage, Personality and constitution); **Periods** (intro once, one line per period with its why line, years only inside the sentence, no date styling); **Popular tradition, not in classical texts** (mangal block, dashed card); then **Chart details** (uncertainty panel, charts, planets, dasha, panchang/Avakhada) as the appendix; **Glossary**; share card; provenance line.                                                                                                                                                                                                                                                                                                                                                                                    |
| 3   | Domain cards               | `components/readings/domain-card.tsx`, `verdict.tsx`, `lib/readings-model.ts`               | Title (h3), verdict label from predict's `stateLabel` (Favourable / Mixed / Challenging / Not enough data, also Leans … / No clear indication) in a neutral pill (`bg-secondary`, no red/green) with a line icon per tone (rising sun, balance, hill path, question mark; `aria-hidden`). Summary paragraph, merge note, time-needed note. Families with something to say, under predict's plain headings ("Lord of the seventh, from the lagna") with the family state on the right. Deciding lines (`counted`, then same-graha `counted-under` notes, then `alternative` lines) first; `lower-rung`, `outweighed` and labelled `counted-under` lines in a closed `<details>` "More detail: N finding(s) counted for less", each with its role label. Notes and unevaluated labels as muted list items.                                                 |
| 4   | Why?                       | `components/readings/why.tsx`, `loadProvenance` (facade)                                    | Every finding line (and the mangal block) has a `<details data-print="closed">`: summary "Why? Parashara, BPHS 18.5" (author + work + verse from the locator; the e-text scheme in brackets is dropped, never printed). Opening it imports that rule's provenance record (its own chunk) and shows, per source, "Brihat Parashara Hora Shastra 12.4", the verse in Devanagari (`lang="sa"`, Noto Sans Devanagari via `font-deva`), "Our translation: …", then "Uncertain readings of the verse" (`uncertainReadings`, de-duplicated), "How the verse becomes a rule:" (`interpretation`) and, for drafts, "The translation and this reading are drafts…". Unknown record: "The source record could not be loaded." Author map: BPHS → Parashara, BJ → Varahamihira (Brihat Jataka), MC → Daivajna Rama (Muhurta Chintamani); other works print as cited. |
| 5   | Glossary                   | `components/readings/glossary-text.tsx`, `glossary-list.tsx`, `components/ui/toggletip.tsx` | Terms are found with the glossary's own `match` patterns, only for the ids the report lists, and underlined (dotted, primary) the **first time per card** (per Periods / popular block), not on every line. Each is a toggletip button: Enter/Space/tap toggles, Escape closes and keeps focus, tap elsewhere or tabbing away closes; `aria-expanded` + `aria-controls`; the note (term, Sanskrit/Hindi term, one line, "See the glossary") follows the button in the DOM and is kept inside the viewport on phones. A Glossary section closes the report page (terms the report uses); /about has the whole glossary, rendered at build time (no glossary JSON in its JS).                                                                                                                                                                              |
| 6   | Uncertain time             | `domain-card.tsx`, `uncertainty-panel.tsx`                                                  | Per-line qualifiers come from predict unchanged ("Depending on your exact birth time, …", "At another time within your birth-time range, …"). A card shows predict's `timeSensitive` note at the top, and for any non-exact time the link "See how your birth time affects this" to the uncertainty panel (`id="uncertainty"`, now first in Chart details).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 7   | Draft badge and disclaimer | `domain-card.tsx`, `readings.tsx`                                                           | Per card a small dashed "Draft reading" toggletip ("Not yet reviewed by a qualified reader."), shown while the summary entry is not `reviewed`; on paper it is the text "Draft reading: not yet reviewed by a qualified reader." Above the cards: "These readings set out what the classical Jyotish texts say about the placements in your chart. They are traditional interpretations, not scientifically validated predictions." with a link to /about, where Narlikar et al. 2009 is cited (unchanged, only there).                                                                                                                                                                                                                                                                                                                                  |
| 8   | Compatibility              | `components/compat/person-readings.tsx`                                                     | predict exposes a marriage reading per chart (in each person's report), so the result adds "Each person's own reading" with a link to each person's `/report/#v1:…` ("Test Bride: report and marriage reading") and the note that matching adds no combined reading. No new combined text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 9   | Print                      | `app/globals.css`, `components/print/print-prep.tsx`                                        | `beforeprint` opens every closed `<details>` except `data-print="closed"` (so More detail and the dasha periods print open, Why? stays closed); for emulated print without the hook, `details:not([data-print='closed'])::details-content` is made visible (Chromium). Why? prints as "Source: Parashara, BPHS 18.5"; a Why? opened on screen still prints only that line. Glossary buttons print as plain words; their notes and the badge toggletip are hidden. Long readings sections may break across pages (`.print-section`); Chart details starts on a new page; the glossary prints at the end.                                                                                                                                                                                                                                                  |
| 10  | i18n                       | `i18n/en.json`                                                                              | 38 new keys (`readings.*`, `glossary.*`, `why.*`, `source.*`, `compat.reading*`, `about.glossary`), plurals via `tn()`. The raw-string lint passes. All reading text is predict's catalogue output (`Text.text`) as built, so it localises with predict. The placeholder and its three keys are gone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 11  | In-page links              | `components/ui/jump-link.tsx`                                                               | Found by e2e: a plain `#glossary-lagna` / `#uncertainty` link replaced the report's `#v1:` fragment and so the chart (`hashchange` re-decodes it). `JumpLink` scrolls to and focuses the target without touching `location.hash`; the e2e checks the URL is unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## 2. Facade additions (`packages/predict/src/api.ts`, appended)

- `buildReport` and the types `AssembledReport`, `DomainReport`, `FamilyReport`, `FindingLine`,
  `FindingRole`, `PopularBlock`, `ReportOptions`, `TimingLine`, `TimingReport`, `ContentLocale`,
  `Text`, `TimingReading`, `PopularMangal`, `DomainState`, `FamilyState`, `ReviewStatus`,
  `RuleMatch`.
- `ProvenanceSource`, `ProvenanceRecord` (the reader-facing subset of a record) and
  `loadProvenance(ruleKey)`: validates the key (`/^[a-z0-9-]+(\.[a-z0-9-]+)+@\d+$/`, so no path
  tricks) and `import()`s `../provenance/${key}.json`. Webpack makes one lazy chunk per record
  (37 records, 1.5–2.4 KB gz each); Vitest resolves the same import. Unknown key -> `undefined`.
- `loadGlossary(locale)`: `import()` of `content/${locale}/glossary.json` (lazy chunk; same mapping
  as `glossary()`).

`packages/web/next.config.ts` marks `packages/(predict|engine)/src/*.ts` `sideEffects: false`, so
webpack drops facade re-exports a page does not use (without it, adding `buildReport` to the facade
pulled about 15 KB gz into every page that imports constants from it, and the glossary JSON was
already in four pages' initial JS). Both packages have no import-time side effects the app relies
on; unit and e2e suites pass with it.

## 3. Sizes (gzip -9, `pnpm --filter @jyotir/web budget`, root build)

| Page / item                             | Initial JS | M4a2     |
| --------------------------------------- | ---------- | -------- |
| `/report`                               | 185.5 KB   | 187.1 KB |
| `/compatibility`                        | 202.6 KB   | 199.7 KB |
| `/generate`                             | 179.7 KB   | 186.2 KB |
| `/people`                               | 162.5 KB   | 169.0 KB |
| `/`, `/about`, 404                      | 143.8 KB   | 142.6 KB |
| worker chunk (engine + rules + content) | 53.6 KB    | 25.4 KB  |
| one provenance record (lazy, on Why?)   | 1.5–2.4 KB | —        |
| `swe.wasm` (lazy)                       | 188.3 KB   | 188.3 KB |

All pages are within the 250 KB hard gate. The M4a2 column is this branch's base measured the same
way (the M4a2 handoff gives slightly lower figures from its own run). The readings UI costs about
14 KB on /report, and the `sideEffects` rule saves more than that. Rules, catalogues and
`intl-messageformat` are only in the worker; provenance only in the per-record chunks.

## 4. Tests

Vitest, new in `packages/web`:

| File                                         | Checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/readings/readings.test.tsx` (10) | Nehru exact / ±30 min / unknown through the real engine and `readingFor`: readings before Chart details, section order readings → periods → popular → chart details → glossary; Marriage and Personality cards (h3) with a verdict from the four labels, neutral classes, `aria-hidden` icon; disclaimer text; family headings, deciding list = `counted`, More detail closed with "1 finding counted for less" and a lower-rung line labelled "Counted for less"; Why? source "Parashara, BPHS 18.5", `data-print="closed"`, opening shows `lang="sa"` Devanagari in `font-deva` and "Our translation:"; no `etext:` in the readings text; glossary term by keyboard (Enter opens, Sanskrit in the note, Escape closes and keeps focus, Space, tap outside closes); Glossary section with Lagna, Navamsa (D9) and लग्न; draft badge tooltip; periods intro once, first line "Mahadasha of Saturn, 1989 to 2008", no `<time>`; ±30 min card links `#uncertainty` and carries predict's qualifier; unknown time "Not enough data" in both cards and the periods note; a failed reading keeps the chart; a missing record says so. |
| `lib/readings-model.test.ts` (5)             | source lines for BPHS/BJ/MC/other; verdict tones; glossary marking once across texts, first occurrence, no overlap, case-insensitive; lazy loaders equal the catalogue and reject bad keys; family line split (labelled vs same-graha counted-under).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `components/report/report-view.test.tsx`     | updated: no readings without a reading; "Chart details" heading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Independent facts: the published Nehru chart (Cancer lagna, Moon in Cancer), the verse citations
of the provenance records (BPHS 18.5, the Devanagari range) and predict's own catalogue strings;
the verdicts themselves are predict's output and are only checked to be one of the labels.

Playwright, new `e2e/readings.spec.ts` (6) plus changes: Marriage and Personality cards with
verdicts, draft badge and its tooltip, vertical order down to the glossary, popular heading, no
e-text in the text; Why? opens a visible Devanagari verse with `lang="sa"` and "Our translation:",
a loaded font face whose unicode-range covers U+0900, the verse's first font family equals
`--font-devanagari`, and axe has no serious/critical violation with the panel open; a glossary
term reached with Tab opens with Enter (note with Devanagari, axe clean while open), Escape closes
and focus stays, "See the glossary" scrolls to the glossary and leaves the `#v1:` URL as it was;
print media shows the More detail line with its label, Why? as "Source:" + source with the opened
verse hidden, the glossary, the print draft text, glossary words undecorated, and `beforeprint`
opens every More detail but not Why?; ±30 min: the time note and the link focus the uncertainty
panel without changing the URL; /about lists the glossary with लग्न and Narlikar. `smoke.spec.ts`
now checks the two verdicts instead of the placeholder; the compatibility test follows the bride's
report link and finds her Marriage verdict. The existing axe test on /report covers the readings.

## 5. Screenshots (described)

- **Report top (1200 px):** header as before (name, birth line, badges, Save / Print), the LMT
  notice, then "Your readings" in Lora, the grey-green disclaimer box with "About the method and
  its limits", and the Marriage card: "Marriage" in serif, a pale pill with a small balance icon
  and "Mixed", a dashed grey "Draft reading" chip; the summary paragraph with dotted underlines on
  lord, house, navamsa and Parashara; the muted merge note; a rule, then "Lord of the seventh, from
  the lagna" with "Challenging" at the right, the Saturn line and "Why? Parashara, BPHS 18.5" in
  small text.
- **Personality card with a Why? and a term open:** a white popover under "lagna" with "Lagna",
  "lagna (लग्न)", the one-line gloss and "See the glossary"; under the lagna line a light panel
  with "Brihat Parashara Hora Shastra 12.4", the verse in Devanagari, "Our translation: …", then
  12.3 and 12.11a the same way, "How the verse becomes a rule: …" and the draft note. "Lagna lord"
  has its Moon line, then a soft grey box "More detail: 1 finding counted for less" opened with
  the kendra/trikona line, "Counted for less: a stronger finding above settles this group" and its
  Why?.
- **Phone (375 px):** title, verdict pill and draft chip wrap onto two lines; family state under
  the heading; the glossary note (Navamsa (D9), navamsha (नवांश)) stays inside the screen.
- **Print (A4, `page.pdf`):** page 1 the compact header, "Your readings", the disclaimer, the
  Marriage card with "Draft reading: not yet reviewed by a qualified reader." beside the verdict
  and "Source: Parashara, BPHS 18.5" under each line; page 2 Personality with More detail open and
  Periods; page 3 the rest of the periods and the popular block with "Source: Parashara, BPHS
  80.47"; Chart details from a new page; the glossary at the end.

## 6. Decisions worth checking

1. **Which lines are 'counted for less'.** `lower-rung`, `outweighed`, and `counted-under` with a
   role label ("Counted once, as vargottama…") go under More detail. A `counted-under` line without
   a label is predict's same-graha note ("The Moon is also the lord of your lagna, so its condition
   is counted once, under that heading.") and stays visible, as it explains a 'Silent' family.
   `alternative` lines (another instant of the window) stay visible after the deciding ones; they
   carry predict's own qualifier.
2. **Glossary underline once per card**, not per line, so "house" and "lord" are not underlined on
   every line (STYLE.md §3 glosses once per paragraph too). The full entry is always in the
   Glossary section.
3. **Periods and the mangal block have no per-line Why?** for the timing lines: `TimingLine` has
   `window.ruleIds` but no locator, and the source line must print without loading the record.
   The mangal block has a Why? (its match carries the locator). See §7.4.
4. **Popular block when mangal is absent from all three points:** predict gives no text; the web
   says so in one UI string (`readings.popularAbsent`) under the same label. See §7.5.
5. The **interpretation** field is shown as is in Why? ("How the verse becomes a rule"); it reads as
   internal notes in places (§7.1).

## 7. predict / content issues noticed (not fixed here)

1. **`interpretation` is not reader text.** Shown in Why?, it contains software and process terms:
   "FactsView.nature", "profile north-indian@1", "placement-rung 'afflicts' match",
   "decision-tables.md section 7.2", "OQ-DT-5". A reader-facing `noteEn` (or a cleaned
   interpretation) per record would let the panel show the editorial choice without these.
2. **Translations use "the native"** (e.g. BPHS 12.3 "the native has no bodily happiness"), which
   STYLE.md §1 bans in product text; the Why? panel shows translations verbatim.
3. **'n/a' family state renders as "Silent"** (`label.state` `other`). In Nehru's exact chart "Sun
   and Moon, in the birth chart: Silent" sits above the same-graha note; "No deciding finding" or
   "Counted elsewhere" would read better.
4. **`TimingLine` has no locator.** Adding `locator` (and `ruleKey`) per line would give timing
   lines a Why? with a printable source like the findings.
5. **No catalogue text for an absent popular mangal.** `popularText` returns undefined when no
   point has it; a `popular.mangal.absent` entry would keep the block in predict's voice (the web
   uses its own string for now).
6. **Glossary match patterns are broad** (`\bhouses?\b`, `\blord\b`, `\bParashara\b` via the BPHS
   entry), so nearly every report lists most entries; fine for the glossary section, but a
   per-text first-use list from predict would be more exact than re-running the patterns in web.
7. **`buildReport` without `asOf`** pushes an `INVALID_INPUT` warning; the web always passes the
   link's as-of, so it does not appear.

## 8. Open issues

1. Hindi: the UI keys are ready; reading text needs predict's `hi` catalogue and glossary.
2. WebKit/Firefox e2e (plan §11) still to add; `::details-content` is Chromium-only, the
   `beforeprint` hook covers real printing elsewhere.
3. A per-person marriage verdict on the compatibility page (from each person's reading) would be
   cheap now (the worker returns it with the facts) if wanted; only links for now, as asked.
4. The interpretation and translation fixes in §7 are content work for the predict agent.
