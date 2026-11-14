# ADR 0024: Nabhasa yogas

Status: Accepted (C1; wired into the catalog by ADR 0027)

## Context

BPHS chapter 35 (Santhanam numbering) gives the 32 nabhasa yogas: 3 ashraya, 2 dala, 20 akriti and 7 sankhya. The definitions are in verses 7 to 17 and the results in verses 18 to 49. We checked the chapter number, the definition verses and the result verse numbers against the e-text at enjoylearningsanskrit.com (chapter 35) in November 2026. The verses are terse, so several readings are possible. The code is `packages/predict/src/yogas/nabhasa.ts`, with group `'nabhasa'`. It is not yet wired into the yoga catalog.

## Decision

1. **Precedence.** A sankhya yoga counts only when no dala or akriti yoga holds. Verse 35.17 says the sankhya yogas apply "leaving aside the others already stated" (_vihāyānyān udīritān_). We apply that clause to all seven sankhya yogas, not to Vina alone. Ashraya yogas do not block a sankhya yoga. If they did, Gola could never occur, because seven grahas in one sign are always all in a movable, fixed or dual sign. Ashraya, dala and akriti yogas are reported side by side when several hold. We found no verse in BPHS 35 that ranks them, and the Varahamihira ranking was not checked in this session.
2. **Grahas.** The seven grahas only. Rahu and Ketu never count, as in the texts.
3. **Benefics and malefics.** The Moon, Mercury, Jupiter and Venus are benefics, and the Sun, Mars and Saturn are malefics, fixed, as in ADR 0013 item 5. The waxing or waning Moon and Mercury's company are not used.
4. **Figures need every house occupied.** For the akriti yogas defined by a set of houses (Gada, Sakata, Vihaga, Sringataka, Hala, Kamala, Yupa to Danda, Nauka to Chapa, Ardhachandra, Chakra, Samudra), all seven grahas must be in the set and each house of the set must hold at least one graha. The verses speak of grahas "in seven signs" or "in six signs" (_bhasaptagaiḥ_, _ṣaḍbhagaiḥ_), the same wording the sankhya verses use for the number of occupied signs. This makes the figures exclusive. For example, all grahas in the 1st and 7th is Sakata, not also Nauka. The seven-house figures therefore need one graha in each house.
5. **Mala and Sarpa.** Benefics occupy exactly three of the four kendras and no malefic is in a kendra, or the reverse for Sarpa. The verse says "benefics in three kendras". We read the kendras as held by that class alone.
6. **Hala.** All grahas in the trines counted from the 2nd, 3rd or 4th house, that is 2-6-10, 3-7-11 or 4-8-12. The verse says "trines from another house", meaning other than the lagna, which gives Sringataka.
7. **Vajra and Yava.** All benefics in the 1st and 7th and all malefics in the 4th and 10th, or the reverse, with all four houses occupied. With Mercury and Venus counted as benefics, these cannot occur in a real sky, because Mercury and Venus stay close to the Sun. Commentators have noted this. We implement the verse as written.
8. **Vapi.** All grahas outside the kendras, as BPHS 35.12 states. Varahamihira's narrower form, all in the panapharas or all in the apoklimas, is not used.
9. **Ardhachandra.** BPHS 35 names it and gives its result (35.40) but no condition. We take the condition from Brihat Jataka chapter 12: all grahas in seven consecutive houses that start from a house that is not a kendra. That locator is from memory and is marked unchecked.
10. **Lagna.** The ashraya yogas need no lagna. Every other class does. The sankhya yogas also need it, because the precedence rule must rule out the akriti yogas first.

## Content

No nabhasa yoga has death or longevity as its only result, so none is excluded. Several results mention long life (Kamala 35.30, Shakti 35.34, Chatra 35.38), loss of family (Danda 35.35) or a named illness and body part (Sakata 35.24, Nala 35.20). The meanings leave those clauses out and keep the rest. Hardship results (Sarpa, Sakata, Shakti, Danda, Kuta, Yuga, Gola) are described as tendencies to be met.

## Consequences

The test (`packages/predict/test/nabhasa.test.ts`) uses three hand-built charts taken from the verses. We could not check a published example chart in this session. A later check against Raman's "Three Hundred Important Combinations" would be worth adding.
