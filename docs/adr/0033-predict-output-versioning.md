# ADR 0033: Predict output versioning

Status: Accepted (BPHS group D follow-up)

## Context

ADR 0014 versions the engine: any change to a computed value bumps the engine's MINOR version. The predict layer has its own version, `contentVersion` in `packages/predict/content/en/report.json` (an `x.y.z-rN` series, shown as `en@…` in every report). Until now it was read as covering only the catalogue text. But predict output also depends on code that is not text: the yoga catalog decides which conditions fire, and the descriptive modules decide which readings a chart gets. Group C added 71 yogas (ADR 0027) and did not bump the content version, so two reports with the same version line could differ.

Group D also raised a second question. A descriptive reading can speak to a report domain, such as a verse about difficulty with children on a chart whose children verdict is favourable. The spec does not say what the report should do then.

## Decision

1. **One version for all predict output.** The content version covers everything the predict layer outputs for a given engine version: the catalogue text, the domain tables and rules, the yoga catalog (which conditions fire and how they read) and the descriptive readings (which entries fire, their text and their domain codes). Any change that alters a report for some chart bumps the `-rN` suffix in the same commit. A change to yoga detection or yoga text counts. The engine version stays separate and follows ADR 0014.
2. **Group C is covered by group D's bump.** Group C's 71 yogas shipped without a bump. The group D bump to `en@0.4.1-r7` is taken to cover them, since no release came between the two. This follow-up changes output again (the precedence lines and the content fixes below), so it bumps to `en@0.4.1-r8`.
3. **A descriptive reading never stands flat against its domain verdict.** Each descriptive entry that speaks to one of the seven report domains carries a code for that domain and a direction, supportive or challenging (`packages/predict/src/descriptive/domains.ts`). A reading that says both ways about a domain, or names it only in passing, carries no code for it. Personality is coded only for bodily comfort and general happiness, which is what its table judges (BPHS 11.2, 12.1), never for character traits. When a reading's direction disagrees with the domain's state at the stated birth instant (supportive against `challenging` or `leans-challenging`, challenging against `favourable` or `leans-favourable`), the report adds `label.placements.precedence` right after the reading. That line says the overall reading for the domain weighs this placement with the rest of the chart and takes precedence. `mixed`, `insufficient` and `no-indication` never disagree. No verdict changes.
4. **Why the domain verdict wins.** The spec does not settle this case, so the rule follows its spirit. Decision tables section 2 decides a family by precedence, not by counting, and section 4 says only a decision table combines the evidence, in named rows. A descriptive reading is one placement read on its own, with its verse's conditions unevaluated (ADR 0028 point 2), so it is at most one input that the table has already weighed. No named bhanga applies, because the descriptive modules evaluate no cancellations.

## Consequences

The version line in a report now identifies its full predict output, so a pinned review snapshot changes only with a bump. `docs/handoff/engine-version.md` states the rule beside the engine's. A reviewer of a yoga or descriptive change should look for the bump in the same commit.

On the nine review fixtures, 14 readings disagree with a verdict and carry 15 precedence lines (Saturn in Leo on Nehru's chart disagrees on two domains). They are on Nehru (2 readings), Tagore (5), synthetic A (4) and synthetic B (3). By domain the lines are children 9, marriage 2, personality 2, education 1 and health 1. The domain codes are editorial and rest on the English text. A proposed spec addition (decision tables, a new section after section 4) is in `docs/handoff/bphs-d.md` for the user to decide.
