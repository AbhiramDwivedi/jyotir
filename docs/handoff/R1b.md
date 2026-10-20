# R1b handoff: pre-release fixes to the web app and engine

Date: 2026-10-20. Branch `r1b/web-engine-fixes` from `origin/main` @1d53ab2. Scope: `packages/web/**` (not `components/readings/why.tsx` or its test) and `packages/engine/**`. Nothing in `packages/predict/**` changed (see section 4 for one consequence there). Source: the final editorial review of the built site.

`pnpm verify` passes: format, lint, typecheck, dependency-cruiser (no violations), vitest **57 files, 2137 tests**, web build + bundle budget, pytest 35. `pnpm --filter @jyotir/web e2e` (Chromium, Playwright 1.56.1): **29 passed** (24 before, 5 new in `e2e/r1b.spec.ts`).

## 0. Counts

| Suite                    | Before | After | New                                                                                       |
| ------------------------ | ------ | ----- | ----------------------------------------------------------------------------------------- |
| `packages/engine` vitest | 308    | 315   | `test/stated-instant.test.ts` (5), `test/wording.test.ts` reader-text checks (2)          |
| `packages/web` vitest    | 101    | 120   | `report/r1b.test.tsx` (13), `compat/compat-view.test.tsx` (5), `readings.test.tsx` N3 (1) |
| Whole repo `pnpm test`   | 2111   | 2137  |                                                                                           |
| `packages/web` e2e       | 24     | 29    | `e2e/r1b.spec.ts` (5)                                                                     |

Sizes (`pnpm web:budget`, root build): `/report` 190.5 KB initial JS, `/compatibility` 204.8 KB, worker 54.5 KB; all within the 250 KB gate.

## 1. Item table

| #   | Item                                          | Fix                                                                                                                                                                                                                             | Tests (fail before)                                                                                       | Commit                          |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------- |
| B3  | Lagna degree on a ±30 min chart               | Engine: the segment holding the stated instant is evaluated **at** that instant (window midpoint for an unknown time). Web: the planets table says which instant it shows                                                       | `engine/test/stated-instant.test.ts`; `r1b.test.tsx` B3 (housesEx/calcUt); e2e "B3" (Cancer 3°43′)        | `b03459e`, `e0a788f`            |
| B2  | Developer artefacts on the compatibility page | Engine reader strings rewritten (no `match.py`, `MC`, arrows); web cites "Muhurta Chintamani 6.33", drops the e-text lines; "Source: Parashara, BPHS 80.47."; engine line's `north-indian@1` -> `v1`                            | `wording.test.ts` (engine); `compat-view.test.tsx`; e2e "B2" scans every page, screen and print           | `ed60aad`, `829433a`, `e0a788f` |
| S7  | Unknown time: dasha and positions             | Both mahadashas named when the as-of MD differs across the day; "from birth (… years left at birth)" / "from birth" / "before birth" for periods that began before the birth; positions note with the changing facts and a link | `r1b.test.tsx` S7 (4); e2e "S7, N1, N3"                                                                   | `e0a788f`                       |
| S9  | Compatibility wording                         | Plain koota sentences, Tara explained in one line, "an unfavourable tara" (no tara names), "Dosha before any exception", badge spacing, neutral line after the total; no death words                                            | `wording.test.ts`; `compat-view.test.tsx` (low and high totals); e2e "B2" (S9 part)                       | `ed60aad`, `fdf41c1`, `829433a` |
| S12 | Report header                                 | Technical line moved into Chart details (`method-line`); BOUNDARY_NEAR diagnostics merged into one sentence, whole minutes, shown once                                                                                          | `r1b.test.tsx` S12 (2); e2e "B3"                                                                          | `e0a788f`                       |
| S13 | Engine line at the top of PDFs                | Removed from the print header; the report and compatibility pages end with it as a `<footer>` (screen and print)                                                                                                                | `r1b.test.tsx` S13; `features.spec.ts` print test updated; e2e "S7, N1, N3"                               | `e0a788f`, `829433a`            |
| N1  | Print                                         | Notices carry `print-keep` (the print CSS hid every `role=status`), so the unknown-time banner prints; "Open one to see its antardashas." is `screen-only`                                                                      | `r1b.test.tsx` N1; e2e "S7, N1, N3" (print media)                                                         | `e0a788f`                       |
| N2  | Landing                                       | "… never leave this device unless you share a link."; lead mentions the draft traditional readings; tagline "Your Vedic birth chart, / with the verse behind each reading."; site description                                   | e2e "N2, N4"                                                                                              | `d7b8897`                       |
| N3  | Phone scroll, orphaned "("                    | The hidden chart table is wrapped in an `sr-only` div (a table ignores the 1 px box: 21 px overflow at 320 px); a no-break space before every "(" in reading text (length-preserving, term offsets hold)                        | e2e at 320/360/375 px (fails before: "Received 21"); `readings.test.tsx` N3                               | `75d6b66`                       |
| N4  | About: mangal description                     | Adds the benefic set-aside (BPHS 80.47), the both-partners cancellation (80.49) and the popular counting                                                                                                                        | e2e "N2, N4"                                                                                              | `d7b8897`                       |
| N5  | Old-birth default as-of                       | `chooseAsOf`: today while the 120-year cycle lasts (birth + 120 years − 2 days), else that date; the report says so (`ASOF_CYCLE_END`)                                                                                          | `birth-form.test.ts`; `r1b.test.tsx` N5 (engine accepts the end for exact and unknown time); e2e "N5, N7" | `e0a788f`                       |
| N7  | Shared link with as-of beyond the cycle       | `withinDashaCycle` moves it to the cycle end before computing (report and compatibility); the report explains (`ASOF_CLAMPED`) instead of the error page                                                                        | `r1b.test.tsx` N7; e2e "N5, N7" (link rewritten to 2030-01-01)                                            | `e0a788f`                       |

Fix-ups: `ae5d1d0`-style follow-ups `engine test: typecheck fix` and `web test: no swe-wasm import` (see `git log`).

## 2. B3: the numbers

Reproduced with Delhi 28.6519 N 77.2314 E, 2024-03-15 14:00 IST (08:30Z), ±30 min (the reviewer's place was not available; their lagna was Taurus, this one is Cancer, the mechanism is the same).

| Instant                       | Lagna (Swiss Ephemeris `housesEx`, sidereal Lahiri) | Shown before the fix | Shown after  |
| ----------------------------- | --------------------------------------------------- | -------------------- | ------------ |
| 14:00:00 IST (stated)         | **Cancer 3°43′**                                    |                      | Cancer 3°43′ |
| 14:04:25 IST (representative) | Cancer 4°40′                                        | Cancer 4°40′         |              |

The lagna frame of that window has five segments (Gemini 28°38′ from 13:30, then Cancer pieces split at the lagna's pada changes: 13:42:35, 13:58:10, 14:13:47, 14:29:25). The stated instant lies in the piece 13:58:10–14:13:47, but `segment.ts` evaluated each elementary interval at its **midpoint** (14:04:25 here, the elementary interval being narrower than the lagna piece), so every continuous value in the 'at the stated time' tables came from that instant: the lagna was off by 57′ (about 4.4 minutes of time) and the Moon by 2′ (Taurus 8°49′ shown, 8°47′ at 14:00). The reviewer was right: the Moon row only _looked_ right because the Moon moves about 0.5′ per minute of time. The exact-time path was never affected (one segment, evaluated at the instant).

Fix (`packages/engine/src/uncertainty/segment.ts`): an anchor (the stated instant, or the window midpoint for an unknown time) represents the elementary interval and every family segment that holds it; a merged segment keeps the value of the piece holding the anchor. Discrete content is constant across a segment, so only continuous values change, and only in the anchor's segment. The other segments still use their midpoints (they are never shown as 'the stated time'). With an unknown time the planets table is therefore exactly at the middle of the day, which the table now says.

Test: `stated-instant.test.ts` checks lagna and Moon longitude at `resolved.utc` against `housesEx`/`calcUt` to 1″ for ±30, ±15, exact and a second chart (Delhi 2010-06-21 05:50 ±30), and the numbers above. Before the fix: lagna off by 0.944° (±30 and ±15) and 0.437° (2010).

## 3. Before and after (examples)

- Tara, before: `bride->groom 7 (Vadha), groom->bride 2 (Sampat); 3/5/7 inauspicious`. After: "Tara counts the nakshatras from one Moon to the other in groups of nine; the third, fifth and seventh are unfavourable. Counted from the bride's nakshatra, the groom's is number 4, a favourable tara; counted from the groom's, the bride's is number 7, an unfavourable tara."
- Nadi dosha, before: `DoshaRaw dosha: same nadi (MC 6.34; match.py).` After: "Dosha Dosha before any exception: both Moons are in nakshatras of the same nadi (Muhurta Chintamani 6.34)." (badge "Dosha", then the sentence).
- Exception, before: `Graha Maitri: exception, MC 6.33` / `Source: Muhurta Chintamani (sanskrit/raw_etexts@1ee0342b jyotiSham/muhurta_chintamani.md L786-787). Translation under review.` After: "Graha Maitri: an exception applies (Muhurta Chintamani 6.33)" / "Holds because Bhakoot is good." / "Our translation of the verse is under review."
- Mangal, before: `Text: sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md L8214-8215.` After: "Source: Parashara, BPHS 80.47."
- After the total: "A low score is a reason to look at both full charts, not a verdict on the couple." (below 18) or "A high score is one favourable sign among many, not a verdict on the couple."
- Boundary notices, before (three alerts): "Close to a boundary: Lagna is 1.83 birth-time minutes from a nakshatra boundary. A few minutes …" ×3. After (one): "Your birth time is close to a boundary; if it is off by about 2 minutes, the lagna's nakshatra, navamsa and dasamsa readings change."
- Unknown time (Delhi 2024-03-15), dasha before: "Sun mahadasha 15 Mar 2018 – 9 May 2022 → …", "Moon mahadasha as of 20 Oct 2026" only. After: "As of 20 Oct 2026 the mahadasha is Sun mahadasha or Moon mahadasha, depending on the birth time." Both rows marked "as of 20 Oct 2026, for some birth times"; the first row "from birth (0.0 to 6.0 years left at birth) → …"; earlier antardashas "before birth"; "The periods below are for a birth between 15 Mar 2024, 00:00 and 15 Mar 2024, 16:08."
- Positions (unknown time): "The birth time is unknown, so the positions are shown for 12:00 local time, the middle of the day. Degrees change through the day (the Moon moves 12 to 15 degrees a day), and so do these: Moon: nakshatra, dignity; Mercury: combustion; Venus: nakshatra; Mars: sign, nakshatra, dignity. See the birth-time uncertainty panel."
- Engine line: before at the top of every PDF (print header) and at the end; after only at the end, "… · profile north-indian v1 · fingerprint …".
- Nehru (1889) default as-of: before 14 Nov 1989 (100 years), now 12 Nov 2009 with "The 120-year Vimshottari cycle from this birth ends in 2009, so the periods are shown as of 12 Nov 2009, the last date it covers, rather than today." A Nehru link with as-of 2030-01-01 used to end on the error page (`ASOF_BEYOND_DASHA`); now "This link asks for the periods as of 1 Jan 2030, after the 120-year Vimshottari cycle …; they are shown as of 12 Nov 2009 …".

The B2 e2e scan (`DEVELOPER = /\.py\b|raw_etexts|@|\.md\b| L\d/` plus death/widowhood words) runs over `/`, `/generate`, `/people`, `/about`, `/compatibility` (empty and with a result that has doshas and an MC 6.33 exception) and the report (exact, ±30 min, unknown), each in screen and print media.

## 4. Decisions worth checking

1. **Representative instant.** Only the anchor's segment moved to the anchor; other segments keep their midpoint. A consumer that wants continuous values at another instant should evaluate there, as before. `representativeAt(t)` returns the anchor for the elementary interval holding it.
2. **predict review fact dumps.** `pnpm --filter @jyotir/predict review` now rewrites `packages/predict/test/review/facts/synthetic-a-window.json` and `synthetic-c.json` (continuous values of the anchor's segment, e.g. synthetic-c Sun 126.3549° -> 126.4380°; no discrete value, verdict or reader text changes). They are predict's files, so this branch does not regenerate them; the predict owner should run the review after merging. No test compares them (all suites pass).
3. **The 120-year limit.** The engine actually lists periods to the end of the mahadasha running at birth + 120 years (Nehru: to 2025), so `dashaCycleEnd` (birth + 120 years − 2 days) is conservative: it is the classical length of the cycle and valid for any birth time in the window. Births 100–120 years ago now default to today (N5).
4. **"from birth" rule.** A period whose earliest start is before the earliest possible birth reads "from birth" (the first mahadasha with its balance, as a range when the time is uncertain); one that ended before it reads "before birth". Dates on or after the birth date are unchanged.
5. **Several current mahadashas** are marked "for some birth times" on each row; with one mahadasha but several antardashas the card says "As of … the antardasha depends on the birth time: Moon/Rahu, Moon/Jupiter" and highlights each.
6. **Tara names** (`TARA_NAMES`) stay in the engine tables for fidelity; reader text gives the count and "a favourable/unfavourable tara".
7. **Editorial notes** of the MC exceptions ("Interpretation note: the condition yadi (nāḍyṛkṣaśuddhi) is read as …") are unchanged: scholarly, with Sanskrit, but no locators; a reviewer may want them shortened.
8. **Neutral score line** threshold is 18 (the "commonly acceptable" figure the page already cites); with several possible totals the low line shows if any is below 18.

## 5. Open issues

- The readings' own uncertainty sentences and the Periods list come from predict and were not touched (predict owner).
- The about page's mangal sentence and the site's convention are now in step; `reference/python` still implements no cancellations (as `CLAUDE.md` says).
- Engine reader strings remain English-only (as before); Hindi needs ids rather than sentences.
