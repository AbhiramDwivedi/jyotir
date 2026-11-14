# BPHS group B: integration

`computeFacts` now computes Ashtottari, Yogini, Chara and Narayana dasha beside Vimshottari (ADRs 0021 and 0022). The predict facade exports their types, and the web report shows them in a compact table under the Vimshottari timeline. The engine version is 0.7.0 (ADR 0014, MINOR), because the facts gained new fields and the Chara and Narayana years changed for one rare case (see below).

## What was added

`FullFacts.bphs` holds four more segmented families. The code is `packages/engine/src/dasha-extensions.ts`.

| Family            | Value                               | Needs a birth time     |
| ----------------- | ----------------------------------- | ---------------------- |
| `bphs.ashtottari` | `OtherDashaValue & AshtottariValue` | no                     |
| `bphs.yogini`     | `OtherDashaValue`                   | no                     |
| `bphs.chara`      | `OtherDashaValue & RashiDashaValue` | yes (absent otherwise) |
| `bphs.narayana`   | `OtherDashaValue & RashiDashaValue` | yes (absent otherwise) |

Each value holds the mahadashas with their antardashas up to the 120-year horizon, and the MD and AD current at `BirthInput.asOf`. Every start and end is a `TimeBounds` over the segment, computed at both ends of the piece, as Vimshottari does. Ashtottari also carries `applies`, the BPHS 46.17 test. It is present only with a known lagna, because the test counts from the lagna lord. The rashi dashas carry their start sign and direction.

All scan fields are `ownSegmentsOnly`, so the existing families keep their segments. The Moon dashas split on the Moon's nakshatra and on the current MD and AD. The rashi dashas split on the signs of the lagna and the grahas, and on the current MD and AD. `BoundaryKind` gained `dasha-other-current` for those current-period crossings.

The extension interface grew three optional parts. `ExtensionInstant` now carries `span` (the piece's start and end side) and `lonAt(point, t)`, so a family can evaluate its periods at both ends of its piece. `FactsExtension` gained an optional `merge`, which widens the bounds when two pieces with equal keys are joined. `segmentBy` passes both through.

The web table (`components/report/other-dashas.tsx`, model in `lib/other-dasha-model.ts`) shows, for each system, the current MD with its years and end date, the current AD, and the next three MDs. Chara and Narayana are labelled as Jaimini rashi dashas. A note under the table credits K.N. Rao for Chara and P.V.R. Narasimha Rao for Narayana where BPHS does not settle the rules. The row says when Ashtottari does not apply by 46.17 and when the value changes inside the birth-time window. The uncertainty panel counts `dasha-other-current` events rather than listing them.

The review snapshots changed only in their `engineVersion` and `fingerprint` lines. The new families are not report fact keys, so they do not appear in the snapshots.

## Behaviour change from the chapter 46 check

The integrator read BPHS 46.155 to 167 in the enjoylearningsanskrit.com e-text verse by verse. Verse 46.164 says that when one lord of Scorpio or Aquarius is exalted and the other is not, the exalted one is taken. The code had no such rule and could pick the other lord when it had more company. `decidingLord` now applies 46.164 after the own-sign checks and before company. This changes the Chara and Narayana years only for such charts. The check also fixed three locators, recorded in ADR 0022.

## School conventions

These rules come from K.N. Rao or P.V.R. Narasimha Rao, not from the verse. ADR 0022 lists them in full.

- Counting to the lord subtracts one.
- A single lord in its own sign gives 12 years.
- Chara repeats the same years after the first twelve signs, and its twelve equal ADs start from the sign after the MD sign.
- K.N. Rao and Narasimha Rao leave the 46.165 exaltation adjustment out of Chara. The facts apply it, because the verse says so, and `charaDasha` offers `exaltationAdjust: false` for their school.
- Narayana as a whole, including its seed, order, second cycle and ADs, follows Narasimha Rao.
- Yogini sub-periods are proportional, starting with the MD's own yogini (ADR 0021).

## Deferred, and why

- Kalachakra dasha is not built. ADR 0023 records that no published worked example pins down both the sign sequence and the years.
- The Narayana seed's strength ladder uses lord degrees, dignity and aspects that are not scan fields. They are taken at the representative instant, and the sign sequence is shifted to the piece ends.
- No pratyantardashas are kept for the four systems, to keep the facts small.
- The second Ashtottari condition in 46.23, about day or night birth and the fortnight, is not implemented. The dasha is computed whether or not it applies.
- There is no web component test for the new table. The e2e run and the engine wiring test cover it only indirectly.

## Unchecked citations

- Whether Santhanam's print numbers chapter 46 as the e-text does is not checked.
- K.N. Rao's Chara AD rule is written from memory and was not checked against his book.
- The Abhijit span in ADR 0021 is from memory.

## Proposed change to docs/spec/contracts.ts

No spec agent exists, so this mirror diff is proposed here and not applied. It applies on top of the diff proposed in `docs/handoff/bphs-a.md`, which is not applied yet either.

```diff
@@ type BoundaryKind
-  | 'chara-karaka';       // the chara karaka order (BPHS 32)
+  | 'chara-karaka'        // the chara karaka order (BPHS 32)
+  | 'dasha-other-current'; // Ashtottari, Yogini, Chara or Narayana MD/AD covering asOf
```

## Tests

- `packages/engine/test/bphs-wiring.test.ts` checks that an exact time fills all four families, that the Yogini start follows 46.199, that the first Chara MD is the lagna sign starting at birth, and that an unknown time leaves out Chara, Narayana and `applies`.
- `packages/engine/test/uncertainty.test.ts` gained an oracle case for `dasha-other-current`, so its property test covers the new fields.
- `packages/engine/test/rashi-dasha.test.ts` gained a 46.164 case.
