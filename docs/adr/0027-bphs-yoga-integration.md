# ADR 0027: Integrating the BPHS group C yogas

Status: Accepted (group C integration)

## Context

Group C added three standalone yoga modules: the nabhasa yogas (BPHS 35, ADR 0024), the raja yogas of BPHS 39-40 with Adhi yoga (ADR 0025), and the pravrajya and daridra yogas (BPHS 79 and 42, ADR 0026). This ADR records how they join the M6c yoga catalog (`packages/predict/src/yogas/`) and the web yogas section. ADRs 0024 to 0026 flagged overlaps with the catalog and some yogas that fire on many charts.

To judge "many charts" we ran `yogaReport` on 3,000 random charts built with the test helper `positionsChart`: a random lagna, Mercury within 27 degrees of the Sun and Venus within 46 degrees, everything else uniform. This is a rough sample, not a real sky, but it ranks the yogas well enough. The figures below are the share of those charts in which a yoga is found.

## Decision

1. **One catalog.** The ids, the five new groups (`raja-extended`, `adhi`, `nabhasa`, `pravrajya`, `daridra`) and the source text `'Brihat Jataka'` are part of the shared `YogaId`, `YogaGroup` and `YogaSource` types. The modules keep their own definitions and detectors. `catalog.ts` lists them after the M6c yogas, and `detectYogas` calls them after the M6c checks. No M6c condition, result or order changes.
2. **No merges.** We found no true duplicate, meaning two entries with the same condition and the same verse. Each overlap below is a narrower rule with its own verse and its own result, so both entries stay.
   - BPHS 40.13 (lagna and 10th lords exchanged) always co-occurs with maha parivartana of houses 1 and 10, and usually with the 34.x raja yoga. Chapter 40 reads it as a tie with those in power, which neither of the others says.
   - BPHS 40.15 (lagna and 5th lords together in a kendra or trikona) is a special case of the 34.x raja yoga by conjunction, and co-occurred with it in 60% of the sample charts that had it. Where 34.15 excludes a lord owning a dusthana, 40.15 still applies.
   - BPHS 39.36, 39.37 and 39.38 co-occurred with the 34.x raja yoga in 100%, 97% and 63% of their charts. Each names a specific set of lords, so they stay.
   - BPHS 42.2 and 42.3 (lagna lord exchanged with the 12th or 6th lord, plus a link to a 2nd or 7th lord) imply dainya parivartana. The daridra verse adds the link and a different reading, so both stay.
   - Gola (all seven grahas in one sign) implies the main pravrajya yoga (four or more in one sign). They come from different chapters with different results.
   - The nabhasa yogas have no counterpart among the M6c groups.
3. **Common combinations.** A yoga found in about one chart in seven or more gets `common: true` on its definition (`COMMON_COMBINATIONS` in `catalog.ts`). It stays in the catalog and in `found`. The web section lists such findings last, under "Common combinations", with a note that each occurs in many charts. The set is:
   - Raja 39.30-31, a debilitated graha in house 3, 6, 8 or 11 or aspecting the lagna (23%).
   - Raja 39.33-34, the 5th and 9th lords together or in mutual aspect (17%).
   - Raja 39.41, the Moon and Venus in the 3rd and 11th from each other or in mutual aspect (24%).
   - Daridra 42.8, a malefic in the lagna owning neither the 9th nor the 10th, linked to a 2nd or 7th lord (14%).
   - Daridra 42.9, a lord of the 6th, 8th or 12th in a house whose own lord is itself in the 6th, 8th or 12th, with a malefic linked to it (33%).
   - All seven sankhya nabhasa yogas (Gola to Vallaki). By BPHS 35.17 a sankhya yoga applies whenever no dala or akriti yoga holds, so one of them is found in about nine charts in ten. Pasha alone was 41%, Damini 23% and Kedara 22%. The rare ones (Gola, Yuga, Shoola) are marked too, so the class reads the same way whichever member holds.
4. **Not marked common.** BPHS 40.15 was flagged as broad in ADR 0025, but it was found in only 6% of the sample, so it is listed normally. The M6c yogas are not marked either, although some are common (the 34.x raja yoga was 55%), because this integration does not change existing yogas.
5. **Grouping.** The web section shows found and time-dependent yogas under a heading per group, in catalog order. The pravrajya and daridra groups carry a short note that they describe leanings, not fixed outcomes (STYLE.md section 2).
6. **Checked status.** `yogaReport` marks a definition evaluated or not from its `needsLagna`, as before. The main pravrajya yoga, the Moon-sign pravrajya yoga, Adhi from the Moon and the ashraya nabhasa yogas need no lagna. The sankhya nabhasa yogas need it, because their precedence rule must first rule out the akriti yogas.
7. **Versions.** Yoga output is not engine output. The yogas are computed in `predict` from Facts and do not enter Facts or their fingerprints. Their strings live in the catalog, not in `report.json`. M6c added the catalog without bumping either the engine version or `contentVersion`, and this integration does the same.

## Consequences

The yoga list is longer. On the review fixtures group C adds between zero and five findings per chart, most of them common combinations, which now sit at the end of the list. The common threshold rests on a random sample, not on real charts or a published frequency table. A later pass over real birth data may move a yoga in or out of the set, and that is a one-line change in `catalog.ts`.
