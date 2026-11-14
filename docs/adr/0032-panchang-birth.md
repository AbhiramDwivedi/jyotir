# ADR 0032: Panchang birth readings

Status: Proposed (group D, descriptive content)

## Context

The report can describe the birth's tithi, karana and nithya yoga. The code is `packages/predict/src/descriptive/panchang-birth.ts`, with text in `packages/predict/content/en/descriptive/panchang-birth.json`.

BPHS gives no reading of the person for these limbs. Its chapters 85 to 89 (e-text numbering) treat some births as needing a rite (shanti): the new moon (86), the dark-fortnight Chaturdashi (87), Bhadra (Vishti), Vyatipata and Vaidhriti (88). Their results concern other people or call for remedies. BPHS 86.1 reads the parents' hardship, and BPHS 87.2-3 read harm to the parents, and loss of wealth or harm to the person, in some of the six parts of the Chaturdashi.

## Decision

1. **Source.** We take every reading from Jatakabharanam of Dhundiraja, sections tithiphala (16 verses), yogaphala (27) and karanaphala (11). We read the Sanskrit with its Hindi commentary in the edition on archive.org (item `scxy-jatakabharana-tej-kumar-book-depot`, OCR text). Locators are "<section> <verse>" in that edition's numbering, and all 54 were checked in this session. The tradition is 'classical'. Saravali, Phaladipika, Jataka Parijata and Brihat Jataka have no per-limb birth readings, as far as we know (not checked page by page).
2. **Tithis.** The text reads the fourteen named tithis once for both pakshas, then Purnima and Amavasya on their own. So the ids are `tithi.1` to `tithi.15` and `tithi.30`, and tithi index n (1 to 30) maps to n, except that 16 to 29 map to n minus 15.
3. **Yoga names.** Ids follow the engine's `YOGA_NAMES`. The text's Aindra is `indra`, and its two "Siddhi" verses (16 and 21) are Siddhi and Siddha by position.
4. **BPHS shanti chapters.** We do not use BPHS 86 to 88. They prescribe rites and read harm to relatives, which STYLE.md excludes. Each affected entry records this in `omitted`.
5. **Omitted clauses.** Physical descriptions (eyes, neck, thighs, scars, complexion, a thin or soft body) are left out, because STYLE.md allows no body parts. Ayushman's "long-lived" is left out (no longevity). Vyaghata's "one who strikes others" and Naga's "decline of the family" are left out as harm and fear clauses. Vishti's "destroys the enemy with the sword" becomes "overcomes rivals". Shula's named pain and Vyatipata's ailing body become a vague health tendency. Purnima's "many young women" and Ashtami's fondness for women are left out. Hard results such as debt, anger or a contrary streak are kept as tendencies to meet. Each entry's `omitted` names its cuts.
6. **Uncertain time.** `describePanchangBirth` reads the segmented `panchang` series of FullFacts, because FactsView holds one segment and carries no panchang. A limb whose value changes inside the birth-time window is left out, and the fixed ones are returned in the order tithi, yoga, karana.

## Revisions (integration)

- `yoga.shula`, `yoga.ganda`, `yoga.vyaghata`, `yoga.vaidhriti`: "X is read as a birth with …" was not grammatical, and "hard edges to soften" and "a birth that asks for steadiness" were advice the verse does not give. The texts now state the verse's traits plainly ("Under Shula, …", "Vyaghata is linked with harshness and blunt criticism of others").
- `karana.kimstughna` (follow-up, en@0.4.1-r8): "Steadiness in friendships may need work" was advice. It now says "Friendships may be less steady".
- `karana.vishti`: "overcomes rivals" is kept for "destroys the enemy line with the sword", because STYLE.md allows no harm or killing words and the verse's sense is victory over enemies.

## Consequences

The readings rest on Jatakabharanam, a later text (about the sixteenth century, from memory), not on BPHS. A later source with different readings would be a new ADR. Jatakabharanam is a new source text for the integrator, as is the `{ panchang }` input in place of a FactsView.
