# Review M6a.1 (decision tables v0.4.0-draft)

The owner's decisions of 2026-10-31 on the spec defects listed in `docs/handoff/M6a.md` §6, and how spec v0.4.0-draft settles them. **Classical** means the change follows a located verse; **editorial** means it is our choice.

## A. Owner decisions

| # | Decision | Where | Kind |
|---|---|---|---|
| 1 | Fix the ten defects of the M6a handoff §6 (table C) and the matching principle texts in code. `SPEC_VERSE_GAPS` is dropped from `decision.test.ts`. | §11-§16 | as table C |
| 2 | Rules reused across domains become twins: their own ids, built from one shared factory, with an equivalence test on the nine review charts and the 65-chart health set. | §2.5, §13, §15 | editorial |
| 3 | OQ-DT-20 adopted and closed: marriage and personality use the §2.2 subject-kind rule (`marriage@0.3.0-draft`, `personality@0.3.0-draft`); base facts are subject-first, so `marriage.bhavesh.7th-lord-with-malefic@2` and `personality.bhavesh.lord-with-malefic@2` list [lord, malefic]. The marriage pin becomes a post-change regression pin, `V3/semantic/counting/marriage-personality-pin-1` (was `marriage-unchanged-1`), and a gate test pins the nine rendered review reports. | §2.2, §3.3, §6, §7, §16.6, §17 | editorial |
| 4 | Children gets vargottama rules: `children.bhavesh.vargottama@1` and `children.karaka.vargottama@1`, with §16.4 fixtures (positive, negative, and boundaries for the debilitation policy and a Leo or Scorpio lagna). | §2.3(b), §14.2, §16.4 | classical basis (BJ 1.14); the role rule editorial |
| 5 | §2.3(b) stated exactly: a vargottama match goes to the graha's highest role; with no vargottama rule there, the graha is listed and no match is added; it never falls through; health's K has no vargottama rule. | §2.3(b), §3.3 | editorial |
| 6 | The health 12.3 rule moves to @2: it states only a malefic joining the 1st with no benefic aspect; a malefic aspecting the 1st is stated only by the malefic-aspect twin. The health state is unchanged on every chart. | §13 | classical in substance (12.3); the split editorial |
| 7 | V18: the 24.109-120 readings are e-text only; printed edition not checked. Defect 3 fixed in the same row. | §11.1, §15.1, research §1.3 | editorial (a provenance note) |
| 8 | M6a.1 follow-up F2: a §2.2 subject with no lord or kāraka role in the domain ranks the bhava inputs above karaka and yoga, so a kāraka-relative reading of a placement the house states (Venus in the lagna, the 7th from Venus = the 7th) counts under B, as a coinciding frame merges (plan §6.3). Reverses the K-over-B direction of the O2 example; O2's single count stands. | §2.2 item 2, §16.6 `no-role-to-bhava-1`, `-2` | editorial |

## B. Version changes

- Spec v0.4.0-draft; `marriage@0.3.0-draft`, `personality@0.3.0-draft`. Neither table changes a row; their inputs are counted by §2.2.
- Rule bumps: `marriage.bhavesh.7th-lord-with-malefic@2`, `personality.bhavesh.lord-with-malefic@2`, `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2`.
- New rules: the health and education twins (§2.5), `children.bhavesh.vargottama@1`, `children.karaka.vargottama@1`.
- Tables career, wealth, health, children and education gain a Wording column (§5); marriage and personality keep four columns.

## C. Defects fixed (M6a handoff §6)

| # | Defect | Fix | Kind |
|---|---|---|---|
| D1 | §16.5 `own-house-lord-1` was impossible: Mercury in Virgo with the Sun in Aries. | New chart: Taurus lagna, the Sun at 20° Leo, Mercury alone at 11° Virgo (21° from the Sun, not vargottama). Same name and assertions. | editorial (fixture) |
| D2 | §13.2 and §15.2 asked for rule ids reused across domains, which the per-domain evaluator cannot honour. | Twins (§2.5; decision 2). | editorial |
| D3 | §11.1 named only 24.111, 24.114 and 24.119 as having no work clause. | 24.111-115 and 24.119 have none; the row says so. | classical (reading of the verses) |
| D4 | Mirror rows' principle cells: CAR-05 lacked the editorial label, CHI-05 omitted 16.7 *kaṣṭāt*, WLT-05 omitted 22.11. | All three cells corrected, in the spec and in code. | as the mirrored rows |
| D5 | §14.2 N said "the 5th of D7 (the B rules)", but only benefic-in-5th had a D7 frame; C2 said "in or aspects". | The D7 frame is listed per rule; the D7 5th is read by occupants only, aspects are not read in the D7 (as the marriage D9, §6.2); C2 corrected. | editorial |
| D6 | §13.2 cited 11.15 for malefic-aspects-1st (no such clause) and 11.14 for benefic-aspects where §7.2 gives 12.4; HLT-02 omitted 12.4. | §13.2 cites 12.3 and 12.4b (with 11.14); HLT-02's principle includes 12.4. | classical |
| D7 | §12.1 printed *mṛtyujāla* in 11.3, contrary to V12. | The clause is cut with "…"; the research file keeps the full verse as its record. | editorial (scope) |
| D8 | EDU-03, HLT and CHI lean rows mixed reader wording into the state cell. | A separate Wording column (§5); `decision.test.ts` compares the four other columns. | editorial (format) |
| D9 | §16 named fixtures per domain, but the fixture check knew only §8. | §5 says fixtures are named in §8 or §16; the §16 intro says a Row value that is not a row id marks a domain-level fixture. | editorial (format) |
| D10 | Research §8 names verses, not terms; the health lint's term list was unstated. | §16.3: §8 is binding for the verses it names; `HEALTH_FORBIDDEN` is our editorial reading of it, applied to the 65-chart set. | editorial |

## D. Renames

- `V3/semantic/counting/marriage-unchanged-1` → `V3/semantic/counting/marriage-personality-pin-1`.
- `V3/semantic/counting/karaka-over-bhava-1` → `V3/semantic/counting/no-role-to-bhava-2` (decision 8 reverses its assertion).
- New fixtures: `V3/semantic/children/vargottama-lord-1`, `vargottama-none-1`, `vargottama-jupiter-both-roles-1`, `vargottama-debilitated-1`; `V3/semantic/review/outputs-pinned-1`; `V3/semantic/twins/equivalence-1`.
