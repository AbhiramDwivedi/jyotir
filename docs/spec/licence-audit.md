# Licence audit v1 (M0b)

Status: **draft v1**, 2026-10-20. Plan §3 R-14 asks for an audit in M0 and again as a release gate (M4). The project licence is **AGPL-3.0**, forced by the Swiss Ephemeris AGPL route (ADR 1). Content is **CC BY-SA 4.0**.

**Method.** I read each licence text in this session and quote it. Where the primary page was unreachable from this cloud environment (see `sources.md` §0), the item is marked **NOT VERIFIED** and becomes an open question. This is an engineering audit, not legal advice.

## 1. Summary

| # | Component | Licence (as read) | Read from | Verified | Compatible with AGPL-3.0 project? | Obligations |
|---|---|---|---|---|---|---|
| L1 | Swiss Ephemeris 2.10.03 (C → WASM) | Dual: AGPL or Swiss Ephemeris Professional License | `LICENSE` in https://github.com/aloistr/swisseph @4daf766 (Alois Treindl, co-author) | Yes for the LICENSE text; **astro.com page NOT VERIFIED** | **Yes, required.** Choosing AGPL obliges "his or her whole software project under the AGPL or a compatible license" | Keep notices; publish complete corresponding source of the site, including the WASM build scripts; don't use the authors' or Astrodienst's names to promote |
| L2 | pyswisseph 2.10.3.2 (`reference/python` oracle only) | AGPL-3.0 | PyPI JSON classifier "GNU Affero General Public License v3"; `LICENSE.txt` in `astrorigin/pyswisseph` is the AGPL v3 text | Yes | Yes | Not shipped to browsers; AGPL applies to the repo anyway |
| L3 | IANA tz code and data | Public domain (BSD-3-Clause for `date.c`, `newstrftime.3`, `strftime.c` if present) | `LICENSE` in https://github.com/eggert/tz (main) | Yes | Yes | None for the data; we ship only data, not those three C files |
| L4 | GeoNames (`cities1000` etc.) | Expected CC BY 4.0 (plan) | geonames.org **unreachable** | **NOT VERIFIED** | Yes if CC BY 4.0: attribution-only data licence, combinable with AGPL code | Attribution on the site and in data files; record the dump date |
| L5 | Next.js | MIT | `license.md` in `vercel/next.js` (canary): "The MIT License (MIT) Copyright (c) 2025 Vercel, Inc." | Yes | Yes | Keep copyright and permission notice in the bundle's licence file |
| L6 | React | MIT | `LICENSE` in `facebook/react`: "MIT License Copyright (c) Meta Platforms, Inc. and affiliates." | Yes | Yes | Same |
| L7 | Tailwind CSS | MIT | `LICENSE` in `tailwindlabs/tailwindcss`: "MIT License Copyright (c) Tailwind Labs, Inc." | Yes | Yes | Same |
| L8 | shadcn/ui (copied component source) | MIT | `LICENSE.md` in `shadcn-ui/ui`: "MIT License Copyright (c) 2023 shadcn" | Yes | Yes | Keep the notice with the copied components |
| L9 | Lora font | SIL OFL 1.1, **Reserved Font Name "Lora"** | `ofl/lora/OFL.txt` in `google/fonts` | Yes | Yes. OFL fonts may be bundled with any software; the font stays under OFL | Ship OFL.txt; **a subset or modified font may not be called "Lora"** (OQ-L3) |
| L10 | Geist font | SIL OFL 1.1 (copyright line "The Geist Project Authors"; no RFN in the google/fonts copy) | `ofl/geist/OFL.txt` in `google/fonts` | Yes (google/fonts copy) | Yes | Ship OFL.txt |
| L11 | Noto Sans Devanagari | SIL OFL 1.1 (copyright line "The Noto Project Authors"; no RFN in the google/fonts copy) | `ofl/notosansdevanagari/OFL.txt` in `google/fonts` | Yes (google/fonts copy) | Yes | Ship OFL.txt |
| L12 | BPHS e-text, `sanskrit/raw_etexts` | **None stated, so all rights reserved by default**: with no licence we have no permission to copy or redistribute whatever in the file is copyrightable | Repository root (README, no LICENSE), checked 2026-10-20 | Yes (absence verified) | **No licence grant.** The ancient wording is PD; any copyright in the transcription stays with its unknown holder (OQ-L1). Quoting individual verses rests on the PD status of the wording, not on any licence | Don't redistribute the file (not in the public repo, not in `horoscope-private` beyond a working copy); quote individual verses only; re-key from a PD printed edition before M4 |
| L13 | Muhūrta Cintāmaṇi e-text, same repository | None stated, so all rights reserved by default | same | Yes (absence) | Same as L12: no licence grant | Same as L12 |
| L14 | Bṛhajjātaka e-text, GRETIL | **CC BY-NC-SA 4.0** (TEI `<licence>`); legacy header: "THIS GRETIL TEXT FILE IS FOR REFERENCE PURPOSES ONLY! COPYRIGHT AND TERMS OF USAGE AS FOR SOURCE FILE." | GRETIL files via `wujastyk/GRETIL-mirror` @0baf718 | Yes (file headers); GRETIL site **NOT VERIFIED** | **The file is not compatible.** NC and its own SA clause conflict with CC BY-SA 4.0 content and with AGPL redistribution. Quoting individual PD verses is a separate question (OQ-L2) | Never commit GRETIL files to the public repo; keep them in `horoscope-private`; attribute GRETIL when quoting |
| L15 | Other e-texts (Phaladīpikā, Sārāvalī, Jātaka Pārijāta, Uttara Kālāmṛta; sanskritdocuments.org; archive.org scans) | — | Hosts unreachable | **NOT VERIFIED** | Unknown | Blocked until verified |
| L16 | Astro-Databank birth data | Terms on the astro.com wiki copyright page | astro.com **unreachable** | **NOT VERIFIED** | Unknown | **Do not put AA data in public fixtures** until verified (OQ-L5). Exploratory V4 notes stay private |
| L17 | Our content: translations, interpretations, report paragraphs, specs | CC BY-SA 4.0 (project decision) | — | n/a | See OQ-L4. Kept as separate works from the AGPL code (content-as-data, ADR 4) | Attribution + share-alike; state the licence in the content catalog and on the site |
| L18 | Generated artefacts (WASM binary, tz files, place shards) | Inherit their inputs: L1 (AGPL), L3 (PD), L4 (CC BY) | — | — | Yes | The WASM is AGPL object code: its source and build recipe must be published alongside |

## 2. Swiss Ephemeris details (L1)

Quoted from the LICENSE file:

> "Swiss Ephemeris is made available by its authors under a dual licensing system. The software developer, who uses any part of Swiss Ephemeris in his or her software, must choose between one of the two license models, which are a) GNU Affero General Public License (AGPL) b) Swiss Ephemeris Professional License. The choice must be made before the software developer distributes software containing parts of Swiss Ephemeris to others, and before any public service using the developed software is activated."

> "If the developer choses the AGPL software license, he or she must fulfill the conditions of that license, which includes the obligation to place his or her whole software project under the AGPL or a compatible license."

> "The names of the authors or of the copyright holder (Astrodienst) must not be used for promoting any software, product or service which uses or contains the Swiss Ephemeris."

Implications for a static site:
- Serving WASM and JS to browsers **conveys object code**. AGPL-3.0 §6 applies, not only §13. The public repository at the exact deployed commit is the "Corresponding Source"; the deploy should embed the commit SHA, and the site footer should link to the source.
- The site may say that it "uses the Swiss Ephemeris", in the copyright/credits notice. It must not use the authors' or Astrodienst's names in promotion.
- **Professional licence terms (price, scope) were not read**: astro.com was unreachable. Irrelevant while we stay on AGPL.
- **Risk.** The SE documentation (`doc/swisseph.htm` @4daf766) says "The Moshier ephemeris is deprecated as part of Swiss Ephemeris. It wil be removed in the the next major release." This is not a licence issue, but it affects ADR 2 (owner decision OD-1 in the handoff).

## 3. Open questions

| Id | Question | Why it matters | Proposed handling |
|---|---|---|---|
| OQ-L1 | Does a plain transcription of a PD Sanskrit text (no stated licence, edition unknown) carry copyright or database rights we must respect? | We quote verses from L12 in public specs and will in provenance records. No licence means all rights reserved: we must assume we have **no** permission for anything copyright would restrict | Quote individual verses with attribution, relying only on the PD status of the ancient wording (normal scholarly practice). Never redistribute the file. Re-key locators against a PD printed edition before M4 |
| OQ-L2 | Is quoting individual verses from a CC BY-NC-SA GRETIL file compatible with CC BY-SA content? | Bṛhajjātaka verses are used in `decision-tables.md` | The verse text itself is ancient. Our position is that the NC/SA terms attach to GRETIL's file and edition work, not to the ancient wording. Confirm with GRETIL by email, or re-key from a PD printed edition |
| OQ-L3 | Does subsetting Lora (to cut bundle size) create a "Modified Version" that may not use the Reserved Font Name? | Bundle budget (plan §12) | Either ship unsubsetted Lora woff2, or rename the subset family (e.g. "Jyotir Serif") and keep OFL.txt |
| OQ-L4 | CC BY-SA 4.0 content combined with AGPL-3.0 code | Translations and paragraphs are data shipped in the bundle | My understanding is that Creative Commons lists GPLv3 as a compatible licence for BY-SA 4.0 (one-way), and GPLv3 §13 permits combination with AGPL. **NOT VERIFIED this session** (creativecommons.org unreachable). Keep the content catalogs as separately licensed files (aggregate) either way |
| OQ-L5 | Astro-Databank terms for using AA-rated birth data in public fixtures | V4 notes, possible V3 expert examples | Block until the astro.com copyright page is read; keep any use private |
| OQ-L6 | GeoNames licence and attribution wording | Offline place shards | Read geonames.org, record the exact attribution line and the dump date in `packages/web` credits |
| OQ-L7 | The PD status of the specific printed editions we will cite (1905 Venkateśvara BPHS, if confirmed; OBRC 1979 reprint behind GRETIL's Bṛhajjātaka) | Plan §17 | A 1979 reprint may carry copyright in its editorial matter. Prefer pre-1930 scans |
| OQ-L8 | Should the Moshier deprecation change the SE pin? | Long-term build | Pin 2.10.03 (still contains Moshier). Revisit at SE 3.x |

## 4. Release-gate checklist (M4)

- [ ] Every row in §1 is "Verified: Yes" or has an owner-accepted waiver.
- [ ] `THIRD_PARTY_NOTICES` lists L1, L3–L11 with their full licence texts.
- [ ] No GRETIL or other third-party e-text file is in the public repo history.
- [ ] No Astro-Databank data in public fixtures unless OQ-L5 is resolved.
- [ ] The site footer links to the source at the deployed commit and states AGPL-3.0 (code) and CC BY-SA 4.0 (content).
- [ ] GeoNames attribution is present.
- [ ] A font subsetting decision is recorded (OQ-L3).
