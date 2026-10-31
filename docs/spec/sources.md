# E-text sources inventory (v1, M0b)

Status: **draft**, 2026-10-20. Covers the seven texts named in the M0b brief. It answers plan §17 "GRETIL / sanskritdocuments.org licences permit our use" **only partly**: most primary hosts could not be reached from this session, so their terms are **NOT VERIFIED**.

## 0. How this was searched, and what could not be reached

This session ran in a cloud container whose network policy allowed GitHub but blocked most other hosts. I tried each host below with WebFetch, and with curl or git where WebFetch failed. Results:

| Host | Result |
|---|---|
| gretil.sub.uni-goettingen.de | **blocked** (DNS failure; proxy 403) |
| sanskritdocuments.org, www.sanskritdocuments.org | **blocked** (DNS failure; proxy 403) |
| archive.org, web.archive.org | **blocked** |
| en.wikisource.org, sa.wikisource.org | **blocked** |
| wisdomlib.org | **blocked** |
| openn.library.upenn.edu, textgridrep.org, b2find.eudat.eu | **blocked** |
| github.com, raw.githubusercontent.com | reachable (git clone, curl) |
| en.wikipedia.org | reachable (secondary information only; never used as a verse source) |

So every verse cited in `docs/spec/` comes from **GitHub-hosted copies**: a GRETIL mirror and the `sanskrit/raw_etexts` collection. Web-search result snippets were used only to find leads. They are **not** treated as having "located" anything.

**Owner action:** to verify the primary sites' terms, allow these hosts in the environment's network settings, or check them from a normal browser: `gretil.sub.uni-goettingen.de`, `sanskritdocuments.org`, `archive.org`, `wikisource.org`, `textgridrep.org`.

## 1. Inventory

"Accessible" means accessible **from this session**.

### 1.1 Bṛhat Parāśara Horā Śāstra (BPHS)

| # | Source | URL | Edition / transcription basis | Terms as stated (quoted) | Accessible |
|---|---|---|---|---|---|
| B1 | `sanskrit/raw_etexts`, file `jyotiSham/parashara_hora_shastra.md` (Devanagari, 97 chapters, ~9.2k lines) | https://github.com/sanskrit/raw_etexts/blob/1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91/jyotiSham/parashara_hora_shastra.md | **Not stated.** No colophon or edition line. The repository README describes its contents as "important raw texts, some not yet proofread". Systematic transliteration garbling (e.g. `श्भु` for शुभ) suggests a converted ITRANS source, plausibly sanskritdocuments.org (**unverified**) | **No licence stated.** There is no LICENSE file, and the README has no licence statement (checked 2026-10-20). No licence means all rights reserved by default. | **yes** (used; re-fetched 2026-10-20 for the review fixes) |
| B2 | sanskritdocuments.org BPHS chapter files | https://sanskritdocuments.org/sanskrit/brihatparashara/ (URL from a search result) | Unknown. The search snippet says some ranges are linked to "scans" and English/Hindi versions | NOT VERIFIED (site blocked) | no |
| B3 | GRETIL | — | **No BPHS file** in three GRETIL snapshots: `wujastyk/GRETIL-mirror` @0baf718 (Feb 2026), `sanskrit/GRETIL-mirror` @48a4ab6, `ambuda-project/gretil` @96e9622 | — | n/a |
| B4 | archive.org "ParasharaHoraSastra" | https://archive.org/stream/ParasharaHoraSastra/BrihatParasharaHoraSastraVedicAstrologyEbook_djvu.txt (from a search result) | Unknown; the title suggests an English translation, possibly a modern copyrighted one. **Do not use until checked** | NOT VERIFIED | no |
| B5 | Pre-1930 printed edition | — | According to Wikipedia (secondary), the first printed edition is "1905, Giridhara Lala Sarma and Govinda Sarma (Sri Venkateswara Press, Bombay)". **Scan NOT LOCATED** (archive.org blocked) | — | no |
| B6 | Manuscript, Penn Kislak Center, Ms. Coll. 390 Item 1806 | https://openn.library.upenn.edu/Data/0002/html/mscoll390_item1806.html (from a search result) | Manuscript | The search snippet says "free of known copyright restrictions"; **NOT VERIFIED** on the page | no |

### 1.2 Phaladīpikā (Mantreśvara)

| # | Source | URL | Basis | Terms | Accessible |
|---|---|---|---|---|---|
| P1 | sanskritdocuments.org jyotiṣa index lists "phaladīpikā" (search snippet) | https://sanskritdocuments.org/iast/jyotisha/ | Unknown | NOT VERIFIED | no |
| P2 | archive.org "Phaldipika फलदीपिका" | https://archive.org/details/phaldipika_202310 (search result) | Unknown; uploaded 2023; possibly a modern Hindi edition (copyright status unknown) | NOT VERIFIED | no |
| P3 | wisdomlib "Phaladeepika by Mantreswara (text and translation)" | https://www.wisdomlib.org/hinduism/book/phaladeepika-by-mantreswara-text-and-translation | Translator and edition unknown; possibly a copyrighted translation. **Cross-check only** | NOT VERIFIED | no |
| P4 | GRETIL and the GitHub corpora searched | — | Not present in GRETIL mirrors, `sanskrit/raw_etexts`, `OliverHellwig/sanskrit` (DCS), `drdhaval2785/sanskritworld_texts`, `sarit/SARIT-corpus`, `s-i-e-v-e/adhyeta-data`, `cltk/sanskrit_text_wikisource` | — | n/a |

**Result (M0b): no accessible Phaladīpikā e-text. Every Phaladīpikā verse is NOT LOCATED.**

**Update (M6a, 2026-10-31).** Two transliteration files were since found: `sanskritdocuments.org/doc_z_misc_sociology_astrology/phaladIpika.itx` and `con-jo-ry/ilx_skt@895fc555503a37bd8dd40cfeeeb1c20d67218251` `corpus/dharmanexus/SA_GS41_phaladipika.xml`, both the same Radu Canahai transliteration (see `research-M6a-verses.md` §7). The Phaladīpikā **text** is public domain; only that transliteration **file** is restricted ("not to be copied or reposted … without permission"). Terms, owner decision 2026-10-31:
- PD is cited for **PD 15.15 and PD 15.17 only** (`decision-tables.md` §11, §15), by chapter.verse.
- The Devanagari given for them is **our own reading**, typeset by us from the verse; no part of the file is copied into the repository. Our emendations are marked as ours and **[uncertain]**.
- Both stay at review status **draft** until checked against a printed public-domain edition.
- Every other PD verse remains cross-check only.

### 1.3 Bṛhajjātaka (Varāhamihira)

| # | Source | URL | Basis | Terms as stated (quoted) | Accessible |
|---|---|---|---|---|---|
| J1 | GRETIL legacy HTML `brhajj_u.htm`, read from the GitHub mirror | Original: http://gretil.sub.uni-goettingen.de/gretil/1_sanskr/6_sastra/8_jyot/brhajj_u.htm · Mirror: https://github.com/wujastyk/GRETIL-mirror/blob/0baf718d8e450821eb0403c03aacc9a4a82316d7/gretil.sub.uni-goettingen.de/gretil/1_sanskr/6_sastra/8_jyot/brhajj_u.htm | "Input by Mizue Sugita, December 12, 1994, based on the edition of Oriental Books Reprint Corporation, Second Edition, 1979". **A 1979 reprint**; the underlying edition is not named | File header: "THIS GRETIL TEXT FILE IS FOR REFERENCE PURPOSES ONLY! COPYRIGHT AND TERMS OF USAGE AS FOR SOURCE FILE." | **yes** (used) |
| J2 | GRETIL TEI `sa_varAhamihira-bRhajjAtaka.xml`, same mirror | https://github.com/wujastyk/GRETIL-mirror/blob/0baf718d8e450821eb0403c03aacc9a4a82316d7/gretil.sub.uni-goettingen.de/gretil/corpustei/sa_varAhamihira-bRhajjAtaka.xml | Same input (TEI conversion, Maximilian Mehner, 2020-07-31) | `<availability>`: "This e-text was provided to GRETIL in good faith that no copyright rights have been infringed. If anyone wishes to assert copyright over this file, please contact the GRETIL management … The file will be immediately removed pending resolution of the claim." `<licence target="https://creativecommons.org/licenses/by-nc-sa/4.0/">`: "Distributed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License." | yes |
| J3 | `drdhaval2785/sanskritworld_texts` `shastra/astronomy-astrology-and-mathematics/bRRihajjAtaka.txt` | https://github.com/drdhaval2785/sanskritworld_texts/blob/576c09eec987a5e3dc7e679be3c9c7b06c6277fb/shastra/astronomy-astrology-and-mathematics/bRRihajjAtaka.txt | A Devanagari rendering with the same table of contents as J1, i.e. derived from GRETIL | No licence file seen at the repository root (top-level listing checked) | yes |
| J4 | sanskritdocuments.org (search snippet marks it "for proofing") | https://sanskritdocuments.org/iast/jyotisha/ | Unknown | NOT VERIFIED | no |
| J5 | GRETIL main page, mirror snapshot | `gretil.sub.uni-goettingen.de/gretil.html` in J1's mirror | The list entry reads "Varahamihira: Brhajjataka (input by Mizue Sugita) brhajj_u.htm" | A text search of the snapshot found **no general licence statement** | yes |

**Licence note (J1/J2).** The verse text itself is ancient and public domain. GRETIL's *file* is offered under CC BY-NC-SA 4.0, and the legacy header defers to the source file's terms. Quoting a few verses with attribution is a different question from redistributing the file. That question is in `licence-audit.md` §3 (open question OQ-L2).

### 1.4 Sārāvalī (Kalyāṇavarman)

No e-text found in any reachable source: the GRETIL mirrors and the GitHub corpora listed in P4. Search results showed only modern printed editions (Chaukhambha, Motilal, Ranjan/Santhanam) and catalogue entries. **NOT LOCATED. Accessible: no.**

### 1.5 Jātaka Pārijāta (Vaidyanātha Dīkṣita)

No e-text found in any reachable source. (The BPHS e-text mentions "पारिजात" only as a dignity state, at line 2947.) **NOT LOCATED. Accessible: no.**

### 1.6 Muhūrta Cintāmaṇi (Rāma Daivajña)

| # | Source | URL | Basis | Terms | Accessible |
|---|---|---|---|---|---|
| M1 | `sanskrit/raw_etexts` `jyotiSham/muhurta_chintamani.md` (Devanagari, 1,588 lines; prakaraṇas 1–13 including *vivāhaprakaraṇa* 6 at lines 686–1035; closing colophon with the author's verse "…मुहूर्तचिन्तामणिम्" and "समाप्तश्चायं ग्रन्थः") | https://github.com/sanskrit/raw_etexts/blob/1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91/jyotiSham/muhurta_chintamani.md | **Not stated** (no edition line) | No licence stated (same repository as B1) | **yes** |
| M2 | GRETIL | — | Not present in the mirrors. GRETIL has Varāhamihira's *Vivāhapaṭala* (`vivahapu.htm`, TEI `sa_varAhamihira-vivAhapaTala.xml`), which may be a useful extra marriage source | — | n/a |

The M1 text is complete enough for the M2 matching exceptions (plan §2, "Matching"), but its verse numbering must be checked against a printed edition first.

### 1.7 Uttara Kālāmṛta (attributed to Kālidāsa)

No e-text found in any reachable source. **NOT LOCATED. Accessible: no.**

## 2. Public-domain translations

**None located in this session.** Pre-1930 English translations would be on archive.org or Wikisource, and both were blocked.

The following leads come **from memory and are unverified**. They must not be cited until a scan is seen and its title page recorded:
- an English Bṛhajjātaka translation from the 1880s (N. Chidambaram Iyer)
- older Hindi editions with commentary (Venkateśvara Press, Bombay)

Copyrighted modern translations remain cross-check only (plan §2):
- Santhanam's BPHS and Sārāvalī
- V. Subrahmanya Sastri's Phaladīpikā and Jātaka Pārijāta
- Raman's works

## 3. Summary

| Text | Accessible e-text | Basis stated | Terms verified | Verses located this session |
|---|---|---|---|---|
| BPHS | B1 (GitHub) | no | B1 has no licence (all rights reserved by default); primary sites not verified | 146. M0b and M3, 65: ch. 34 (46/46, 34.46 being the bridge verse) + 11.2, 11.8, 11.14–16, 12.1–5, 12.11, 18.1, 18.2, 18.4, 18.5, 18.16, 18.18, 32.23, 32.34 (see `functional-nature.md`, `decision-tables.md` §1-§9). M6a, 81 more, cited in the principle tables of `decision-tables.md` §10-§15 with locators in `research-M6a-verses.md`: 3.13, 3.27; 6.10, 6.13; 7.2, 7.3; 11.3, 11.5, 11.6, 11.11, 11.12; 12.6; 13.1, 13.2, 13.4, 13.5, 13.6, 13.10; 16.1, 16.2, 16.7, 16.8, 16.12; 17.13, 17.14; 21.2, 21.3, 21.4, 21.14, 21.15, 21.18, 21.22; 22.2, 22.9, 22.11; 24.14, 24.16, 24.23, 24.24, 24.37, 24.40, 24.43, 24.49, 24.50, 24.52, 24.53, 24.55, 24.57, 24.59, 24.109–122, 24.131; 32.33, 32.35, 32.36; 48.2–4, 48.6–9, 48.17–20; 70.1–3. A half-verse counts as its verse |
| Phaladīpikā | Canahai transliteration (restricted file, not copied) | no | file restricted; text public domain | 2 cited as our own reading, draft: PD 15.15, 15.17 (M6a, §1.2 update) |
| Bṛhajjātaka | J1/J2 (GRETIL via GitHub mirror) | yes (OBRC 1979 reprint) | yes for the GRETIL file (CC BY-NC-SA 4.0) | 5 (BJ 1.13, 1.14, 2.1, 2.5, 20.10) |
| Sārāvalī | none | — | no | 0 |
| Jātaka Pārijāta | none | — | no | 0 |
| Muhūrta Cintāmaṇi | M1 (GitHub) | no | no licence stated | 0 cited (text located, not yet used) |
| Uttara Kālāmṛta | none | — | no | 0 |

## 4. Next steps

1. Re-run this inventory with the blocked hosts allowed, and quote each site's terms line.
2. Find a pre-1930 printed BPHS (1905 Venkateśvara Press, if real) and Bṛhajjātaka scans on archive.org, so that every locator can be tied to a PD printed edition (plan §9 `source.edition`).
3. Collate B1 against B2 and against a printed edition. Record the chapter/verse offsets between e-text numbering and printed numbering in `horoscope-private`.
4. Ask GRETIL whether quoting verses from a CC BY-NC-SA file inside CC BY-SA content is acceptable, or key the verses afresh from a PD printed edition (OQ-L2).
