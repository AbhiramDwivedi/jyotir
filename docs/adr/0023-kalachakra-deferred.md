# ADR 0023: Kalachakra dasha deferred

Status: Accepted (stage A, group B)

## Context

The rule for this feature is to build Kalachakra dasha (BPHS, Kalachakra dasha chapters) only if a published worked example exists to test it against. Such an example must give a birth chart (the Moon's nakshatra and pada, or its longitude) and the resulting sign sequence with years. If none exists, we record why we left it out.

Chapter numbers for the Kalachakra material differ between sources. Search results show chapter 46 verses on Kalachakra results in the enjoylearningsanskrit.com e-text, while other tables of contents place Kalachakra dasha in chapters 49 or 51. Any future work must fix the locator against the Santhanam edition first. We did not verify a chapter.verse for the rules.

## Decision

We do not implement Kalachakra dasha. No code was written.

## Reason

We found no published worked example that pins down both the sequence and the years.

The only worked example we found is on the Saravali website (pages "Balance at Birth Time" and "Cycles of the Chakra"). It names no book source. It contradicts itself, calling the same birth Purva Phalguni pada 3 in one place and pada 1 in another. It also compares the wrong figures when it picks the starting sign, and it never states the final balance or the later signs. Its other page gives three sign-sequence examples without birth data, and it presents them as rival methods.

The published systems also disagree on the points that decide the output.

1. End of cycle. The Saravali page lists four views: move to the next pada, stay in the same pada, move to the first pada of the same nakshatra, or always restart at the first dasha of a pada (said to be used in South India).
2. Deha and jiva. Authors differ on what happens when the sequence reaches the last sign of the group. Shakti Mohan Singh's critical review, as quoted in a search snippet, says the translators and commentators made mistakes in these methods. It also doubts that every native starts from the deha or jiva sign.
3. Gati. Manduka (a jump over one sign), markati (a step back) and simhavalokana (a jump to the 5th and 9th) are described by Sanskrit-based texts. We did not find a source that gives the exact trigger and the exact landing sign for each one, in agreement with the others.
4. Paramayus. Sources give 83, 85, 86 and 100 years depending on the pada. We did not check these against the verses.
5. An Indian software vendor argues that scholars have mistaken bhukti sequences for dasha sequences.

## Sources searched

The search tool covered the Saravali pages on Kalachakra (basics, cycle, balance), several Scribd copies of Kalachakra papers (listed, not opened, so not verified), the Indian Astrology Software blog series "Kalachakra Dasa Demystified", the satyori.com and astrosight.ai explainers, Sanjay Rath's Kalachakra presentation (snippet only), and the Santhanam BPHS volume 1 PDF on archive.org (contents only; the Kalachakra chapters are in volume 2). We did not open scans of Raman, K.N. Rao or P.S. Sastri, and we did not find a worked Kalachakra example from them. That is a gap in the search, not proof that none exists.

## What a future attempt needs

1. A scan or print copy of Santhanam's BPHS volume 2, to fix the chapter and verse numbers and the exact tables (paramayus, sign sequence per pada, deha and jiva).
2. At least one printed worked example with the birth Moon, the full sign sequence with years, and the balance at birth. P.S. Sastri's Kalachakra work and Sanjay Rath's Kalachakra text are the first places to look.
3. A decision on the end-of-cycle view and the gati rules, taken from that text, recorded in a new ADR.
4. Only then, a module `packages/engine/src/dasha/kalachakra.ts` that mirrors the span design of `vimshottari.ts`, with one test against that example.
