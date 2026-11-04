# Review of spec ae9a9c3 (decision tables v0.3.0-draft, M6a domains)

Three independent reviews of `docs/spec/decision-tables.md` §2.3, §2.4, §10-§17 at ae9a9c3, and the owner's decisions on them (2026-10-31). Line numbers are ae9a9c3's. Every item is resolved in the following spec commit; this file records what was found and decided.

- **O** = owner's independent review (must-fix and decided items are owner decisions)
- **R** = logic and constraints review (all 5^n input combinations enumerated per table)
- **V** = verse check against the BPHS e-text (about 92 verses checked, about 72 clean), Phaladīpikā (ilx XML, compared only) and BJ
- **D** = coordinator decision, to be confirmed or overruled by the owner

## A. Owner decisions

| # | Decision |
|---|---|
| O1 | EDU-02 double count. Capricorn lagna, Venus alone in Taurus: L5 favourable (own sign) and B5 favourable from two occupant rules on the same graha. Fix: any bhava match whose base facts overlap a bhavesh match goes to `countedUnder`, whether or not the bhavesh input has a rule for that placement. |
| O2 | CHI-04 bhava/karaka double count. Aquarius lagna, Jupiter in Aquarius, Venus in Gemini: Venus is benefic-in-5th (B) and benefic in the 5th from Jupiter (K). Fix: extend §2.2 to drop bhava/karaka base-fact overlaps before any row counts families. Closes the :809 open question. |
| O3 | No enemy-sign proxy for *balona* / *sabale*. Cite only the dignity the verse names (21.18a debilitation, 22.11 *nīcabhe*). The strength clauses of 21.2, 21.3a and 16.12 are rules returning `FACT_NOT_COMPUTED` until M5; do not drop them silently. |
| O4 | §10.2 change 1 dropped: no own-houses lean exception. No dasha verse supports it; 48.18b-20a gives the 3rd/6th/11th period lord evil results even for benefics. The marriage leans hold for every domain. The natal 13.1b/13.4/22.2 findings still show in the natal reading. |
| O5 | Every 48.x and 70.x verse and 16.8 must be in `research-M6a-verses.md` with the line check before rules cite them. CHI-03 wording pinned to *kaṣṭāt* (now located at the end of 16.7, see V5), never 16.2b's *aputratā*. 48.7a *lābhe bādhā* and 70.3a *dehapuṣṭi* stay draft-flagged. |
| O6 | Health refers to personality as §6 and to "six personality.bhavesh rules of §6.2". Personality is §7.2 with seven bhavesh rules including vargottama. Fix the references and list the reused ids explicitly. |
| O7 | Allow K = mixed in CAR-04, CAR-98 and EDU-98, as CAR-02 does. With four kārakas a mixed K is common and must not veto the house's lean. |
| O8 | An uncertain birth time must not make the whole children domain insufficient. Use the plan §7 time-sensitive flag for D7, as career does for D10. |
| O9 | The 5th-from-Jupiter rules count only the occupants, not Jupiter, as marriage's 7th-from-Venus rule does. Otherwise a Leo or Scorpio lagna loses K entirely. |
| O10 | Drop the D7 lagna-lord dignity from children N. N = the D7 5th, its lord, and Jupiter in D7, by analogy with §6.2, labelled editorial. Re-check example C2. |
| O11 | Label as editorial by analogy: 13.5 cited for "the 2nd lord with any benefic"; 16.12 cited for "any benefic aspect". |
| O12 | Treat 21.18 as one conjunctive verse, as health does with 12.2b. |
| O13 | §13 intro says the base fact is counted once "by §2.1"; §2.1 has no such mechanism. Reword. |
| O14 | Several kārakas: §2.4 applies to **every** domain, personality included (Sun and Moon judged per kāraka, then combined). A ladder that ranks an exalted Sun above an afflicted Saturn compares two significators: a vote in disguise. Separate commit; content version bumped; changed personality rows and fixtures listed in the commit body and in `docs/handoff/M6a.md`. Closes OQ-DT-13. |
| O15 | The kāraka confirms a row or stops it from firing; it never overturns bhava or bhavesh. |
| O16 | Children: the `5th-lord-in-dusthana` rule is dropped. Its trigger is exactly 16.2b (*aputratā*, must-not-use). Children L afflicts on the dignity the verse names (debilitation) and on malefic association only. |

## B. Coordinator decisions (D)

| # | Decision | Reason |
|---|---|---|
| D1 | **One counting rule (generalises O1, O2, R3, R6, R15).** A graha's condition is counted once per domain, in the input where it counts by this order: bhavesh (primary lord, then secondary lord, §2.3a) > karaka > yoga > bhava. A match in a lower input whose base facts overlap a match in a higher input goes to `countedUnder`. If the higher input has **no** match on that graha (e.g. the lord input has no dignity rule for it), the lower match is **not** discarded: it stays where it is. Nothing is silently lost. | R3: Virgo lagna, Jupiter in Virgo; Leo lagna, Sun in Taurus: today the kāraka's affliction is dropped while the lord input never states it. |
| D2 | **K alone may give a lean, in every domain.** CAR-97 and EDU-97 go back to "every input n/a" (§1.1, §5). A lean that rests on the kārakas alone overturns nothing (O15), and it matches MAR-98. | R9 (no-indication with K non-n/a contradicts §1.1); R8 resolved the other way. |
| D3 | **Placement-rung conflicts (R2).** Follow marriage: association rules (with benefic / with malefic, for lords and kārakas) sit on the **aspect** rung, below placement. A lord's good-house and dusthana rules are disjoint by construction (one house), so they never conflict with each other. `10th-lord-related-to-lagna-lord` moves to the `yoga` family (it is a combination of two lords, 21.15 / 48.17b-18a). | §2.1 RULE_CONFLICT: the 10th lord in the 1st with Saturn would be `mixed` with a warning in a large share of charts. |
| D4 | **Health period lines never name the 8th house.** The dusthana lean still applies to health; its reason text in health says only that the period lord is placed in a difficult house, without the house number. The health content lint bans "8th" and "eighth". | R11, owner constraint "no 8th house". |
| D5 | **Children period lines stay**, worded only as "children's matters come to the fore" (activation), never birth, conception or a child's arrival. The children content lint bans birth, conceive, conception, pregnant, pregnancy and arrival. To be confirmed by the owner. | R12 (close to "birth ages"). |
| D6 | **Supports-only inputs.** `InputSpec` gets `directions: 'supports-only'` for inputs whose rules can only support (B11, children B, L4). `validateTable` enumerates only reachable states for such inputs, so `mixedWithoutContradiction` and `asymmetric` stay `[]`; an asymmetry that remains must be labelled editorial in the row. | R7: the existing tests assert both lists are empty. |
| D7 | **Favourable or challenging with one mixed input** (CAR-02/03, WLT-02/03, HLT-02/03, CHI-02/03, EDU-02) is kept, per MAR-02's precedent and O7. The spec states it once in §5 as an accepted case: a mixed kāraka or varga input does not block a row that house and lord decide. | R10. |
| D8 | **Jupiter then Mercury** (education) is display order only; §2.4 treats kārakas alike. Say so in §15. | R14. |
| D9 | §2.4 order: combine kārakas **within each frame** first, then merge frames by §3.2. | R20. |

## C. Logic review (R): bugs and risks to fix

| # | Finding | Fix |
|---|---|---|
| R1 | CHI-05 is not the mirror of CHI-04: (n/a, n/a, chal, chal) gives a full CHI-05 while (n/a, n/a, fav, fav) gives only CHI-98; (n/a, fav, n/a, fav) and its mirror split the same way. A full verdict fires with house and lord silent. | Make CHI-04/05 exact mirrors; neither fires with B and L both n/a (O15). |
| R2 | RULE_CONFLICT pairs on the placement rung (career L, wealth L2, career/education K). | D3. |
| R3 | A kāraka's dignity affliction is dropped when the lord input has no dignity rule for that graha. | D1. |
| R4 | §15.4 E1 and fixture `example-e1`: Saturn 10° Capricorn with the Sun 20° Capricorn is combust (orb 15°, `packages/engine/src/profile/north-indian.ts:84`), so L5 is challenging and EDU-02 cannot fire. | Rebuild the example. |
| R5 | §13.4 H1 and `example-h1`: in the lagna frame Saturn in Gemini aspects the Sagittarius lagna with no benefic aspect, so the 12.3 rule afflicts and B is mixed; in the Moon frame L is the Sun (lord of Leo), not Jupiter. | Rebuild the example; put the 12.3 rule (which covers aspects) on the aspect rung. |
| R6 | §2.3(b), §12.4 W1: Venus in B2 (occupant) and L2 (`2nd-lord-with-benefic`) on one base fact meets WLT-04's "a second family must agree". Career has the same overlap. | D1. |
| R7 | Validator vs supports-only inputs. | D6. |
| R8 | K deciding alone gives a lean. | Kept (D2). |
| R9 | CAR-97, EDU-97 vs §1.1. | D2. |
| R10 | Fav/chal fires with a mixed input. | D7. |
| R11 | Period leans: houses 2/3/11 negative vs the natal tables; the 8th in health. | O4 (kept); D4. |
| R12 | Dated children windows. | D5. |
| R13 | Leo and Scorpio lagnas (Jupiter 5th lord and kāraka): K n/a, so CHI-02/03 never fire; health Leo (the Sun). | O9 for children; for health, record it as a known limit in §13.6. |
| R14 | "Jupiter then Mercury" has no effect. | D8. |
| R15 | Health Y shares base facts with L and B. | D1 (yoga ranks above bhava, below bhavesh and karaka). |
| R16 | §13 cites personality as §6/§6.2. | O6. |
| R17 | `sources.md` §2 BPHS count not updated. | Update. |
| R18 | Fixtures mostly positive. Missing: negative and boundary for CAR-02 (N challenging), CAR-04 (K mixed), WLT-04 (B2 challenging), HLT-03, CHI-04, CHI-05; §2.3(b) with a malefic occupant. | Every row: at least one positive, one negative and one boundary fixture, named in §16. |
| R19 | §11.2 N says §3.3 applies to the D10; §3.3 is D9-only. | Fix the reference. |
| R20 | §2.4/§3.2 order unstated. | D9. |

## D. Verse check (V): fixes

| # | Ref | Problem | Fix |
|---|---|---|---|
| V1 | 48.17b-18a | The two conditions (10th lord in the lagna, lagna lord in the 10th) are joint. | Require both (exchange); cite 21.15 (line 1305, 10th lord in the lagna with the lagna lord) for conjunction in the lagna. Drop 21.9 (about the 11th lord). |
| V2 | 48.1 | A transition verse; it says nothing about any period. | 2nd-lord period line and occupant activation marked editorial; 48.1 not presented as the source. |
| V3 | 48.8 | Speaks of the start of the period; defines no good or bad house. | Say the kendra/trikoṇa + and 2/3/6/8/11/12 − mapping is editorial (as marriage timing has it). |
| V4 | 48.2a | *dehaja* also means "son" (48.4a has *putrajaṃ sukham*). | Mark "happiness of the body" [uncertain]; the health period line must not rest on this word alone. |
| V5 | 16.8 | Lines 940-942 wrong: 940 ends 16.7 (`…सुतं कष्टाद् विनिर्दिशेत् ७`); 16.8 is 941-942, subject uncertain. | Fix the locator; CHI-03 *kaṣṭāt* cites 16.7. |
| V6 | 16.8 / 16.2b | `5th-lord-in-dusthana` re-labels the childlessness condition. | O16: rule dropped. |
| V7 | 16.16 | The result needs `गुरुणा संयुते दृष्टे`; `द्वित्रिकोणगे` most naturally "in the two trikoṇas". | Cite 16.16 only with its Jupiter clause, or not at all; the 2nd-placement rule rests on 24.50 alone. |
| V8 | 24.50, 16.12 | The only children content is a count ("many sons"). | Label as an inference from a number verse (editorial); text never states a number or a sex. |
| V9 | 24.58 | No children clause (rāja-yoga, fame). | Remove from children citations. |
| V10 | 13.6b | Dual: both the 2nd and the 11th lord with malefics. | Require both, or label the single-lord rule editorial. |
| V11 | 13.5 | Needs the 2nd lord in a kendra, the 11th lord in a trikoṇa from it, Jupiter and Venus. | Editorial (O11). |
| V12 | 11.3, 48.4b, 48.7b, 48.2b | Forbidden content printed (*mṛtyujāla*, *dehapīḍā*, *rujobhayam*, "fear of death"). | Cut unused clauses with "…" in the principle tables. |
| V13 | PD 15.17 | Pāda 1 has 13 syllables; `द्युमणिरमरमन्त्री` gives a perfect mālinī. | Adopt it, drop the "split unclear" caveat. Pāda 3 `दिनकरेज्यौ` does not scan: mark it a sense-only emendation. |
| V14 | PD 15.15/15.17 | Line numbers are .itx lines, not checkable against the pinned XML. | Name the .itx as the line source, or give the XML lb numbers (lb 1397-1400, 1405-1408). |
| V15 | PD 15.15 | `सत्वं` kept while the note says सत्त्वं; mid-verse `॥`. | Print सत्त्वं; `।` at the half-verse. |
| V16 | 11.2 | Gloss *kāya*; the verse reads *deha*. | Write *deha*. |
| V17 | 21.18 | The L rule's use of debilitation alone is an editorial split. | O12: one conjunctive verse; L's debilitation rests on 21.3a. |
| V18 | 24.111, 24.114, 24.119 | No work or status clause. | Note as general-good readings, not career content. |

## E. Checked and fine

Every row reachable; no insufficient leak; every table ends 97/98/98c/99; §2.3(a) lagna lists complete (Leo, Aquarius for 2/11; Libra for 4/5; Virgo, Pisces for 1/10); `decision.test.ts` and `frames.test.ts` pass; §2.4 is not vote counting; no numeric weights; the excluded verses stay out. Verses clean: 48.3b, 48.4, 48.6, 48.7a, 48.9, 48.18b-20a, 70.1, 70.2b, 70.3a, 32.14, 32.20, 32.23, 32.33-36, 11.5, 11.6, 11.11, 11.12, 11.14-16, ch. 21 apart from V1/V17, 24.109-120, 6.10, 6.13, 7.1-7.3, 13.1-2, 13.4, 13.10, 22.2, 22.9, 22.11, 12.2-12.6, 17.13b-14a, 16.1b-2a, 3.13, 3.27, PD 15.15, BJ 2.5b.
