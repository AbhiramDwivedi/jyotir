# English content style (predict catalogue, `en`)

Licence: CC BY-SA 4.0 (`LICENSE-CONTENT.md`). Applies to every entry under `content/en/`. The content lint (`packages/predict/test/content.test.ts`) enforces the mechanical parts; the rest is for the writer and the human read-through (plan §11).

## 1. The voice

Write as a good traditional horoscope written in English reads: a learned family astrologer explaining your chart to you across the table. Plain, concrete, unhurried, and sure of the texts without being sure of the future.

- **Second person.** "Your seventh house…", "you may find…". Never "the native" (that is the translators' word), never "users" or "individuals".
- **Concrete.** Name the house, the planet and the sign the finding rests on: "Saturn sits in your seventh house", not "a planetary influence affects relationships".
- **Measured.** The texts state results; we state tendencies. One qualifier per claim is enough: "tends to", "is inclined to", "Parashara reads this as". Do not stack hedges ("may possibly tend to").
- **Name the author.** Most lines attribute the reading to its author: "Parashara says …" (BPHS), "Varahamihira grades …" (Brihat Jataka). "The texts …" is for the few lines that summarise more than one source. Vary the sentence shape; the citation stays.
- **Plain English for Sanskrit idiom.** "Bodily comfort and health", never the translationese "ease of body".
- **Conditional where the texts are conditional.** If a verse says "unless in its own sign", the sentence says "unless" too. If a finding is cancelled or outweighed, say so plainly.
- **No fear.** A difficult placement is described as a difficulty to be met, with the reason, never as a threat. No "doom", "curse", "danger", "beware".
- **No therapy-speak and no wellness talk.** No "self-care", "healing journey", "space to grow", "honour your feelings", "energy", "vibration", "manifest". Say what the chart says and stop.
- **No flattery and no sales talk.** No "amazing", "powerful", "unlock", "empower", "transform your life".

## 2. Sensitive subjects (plan §2, binding)

- **Health only as tendencies.** "Parashara links this with a tendency to minor ailments; it is not a diagnosis." Never name a disease as certain, never advise treatment.
- **Never the spouse's health.** BPHS 18.2 and 18.5 speak of a sickly wife; the catalogue renders them as strain in married life (18.2: "often from circumstances outside the home"; 18.5: "married life may need more patience and support"). The lint rejects "health" within eight words of spouse, wife, husband or partner.
- **Never death, widowhood or longevity.** Several verses we cite speak of these (BPHS 18.3, 18.16 "harm to the wife", 18.17, 48.5 "fear of death", 12.5 "long-lived", the maraka houses). The catalogue never renders them. 18.16's _hāni_ becomes "strain in married life". 12.5's _dīrghāyuḥ_ is left out.
- **No event or date predictions.** Timing lines describe "a period in which marriage matters are read as more supported" or "as asking more patience". They never say "you will marry in 2031". Period dates are the period's bounds, given as years ("in 1936" when a period starts and ends in one year).
- **Gender.** BPHS 18 is written for a man ("the wife"). Product text says "spouse" by default and uses the ICU `{gender, select, …}` slot only where the reader's gender is known; `other` is always "spouse". The karaka for a woman's chart is an open question (decision-tables.md OQ-DT-3); text never claims more than Venus as the karaka.
- **Popular tradition** (non-classical items such as mangal dosha counted from the Moon and Venus) is always introduced with the label "Popular tradition, not in classical texts" and its precise definition, and is never mixed into a classical paragraph. The mangal block names the actual houses, says calmly that most charts have it from at least one of the three points, and gives the classical state with its reason (a benefic beside Mars or aspecting it, BPHS 80.47).
- **Never more than the chart guarantees.** A row summary may claim only what every family-state combination that fires the row guarantees (test/review.test.ts M4 keeps a claim -> required-state map). A family decides on its top rung, so "none speaks against" is never said; say "none of the deciding findings speaks against".
- **Uncertain birth time.** A finding that holds over only part of the birth-time window opens "Depending on your exact birth time, …"; one that holds only at another instant opens "At another time within your birth-time range, …". "Needs the birth time" is said once per domain.
- **No software talk.** No "engine", "computed", "algorithm", "margin of error"; ask for "how sure you are (for example, about 6 am, give or take half an hour)". Reader text never prints e-text locators, row ids or table versions; those stay in the report data and the Why panels.
- **Translations and notes in the Why? panel follow the same voice rules.** The verse translations (`translationEn`, written in `scripts/provenance/verses.mjs`) stay faithful to the Sanskrit but say "the person" or "one born with this placement", never the translators' "the native", and carry no process asides. Each provenance record's `noteEn` (`scripts/provenance/records.mjs`) is the reader's note: one to three plain sentences on any editorial choice or uncertain reading ("The verse can be read two ways here; we follow the reading that …"), with no software or process terms (no rule ids, rungs, frames, D1/D9, open-question ids, file names). The technical `interpretation` is for developers and is never shown. `test/provenance.test.ts` lints both.
- **The Why? panel shows only the clause a rule uses** (R1a): each source's `translationShownEn` (`SHOWN` in `verses.mjs`, or a record's own `shown`) is a faithful translation of that clause, with `omitted: true` when the verse says more; the panel then adds "(The rest of the verse is not used here.)". Clauses on death, killing, widowhood, longevity, a sickly spouse or several spouses are never shown, and a note never hints at them ("what it says of the husband"). Notes say "spouse", never "wife" or "husband", since they are read by every reader. The full `translationEn` stays in `provenance/` for developers; the web loads only `provenance-reader/`.

## 3. Spelling and terms

- **British/Indian English**, consistently: favourable, honour, colour, behaviour, judgement, recognise, centre, programme, travelling.
- Sanskrit terms in plain roman, no diacritics in product text: lagna, navamsa, dasha, mahadasha, antardasha, karaka, kendra, trikona, vargottama. Explain each once in a short gloss the first time it appears in a paragraph if it is not obvious: "the navamsa (the ninth-division chart)", "a kendra, one of the four angles", "a functional malefic for your rising sign: it rules difficult houses whatever its nature". Every such term has an entry in `glossary.json` (term, Sanskrit term, one plain line); the report lists the glossary ids its text uses so the web can link them.
- **Malefic Moon and Mercury say why.** BPHS 3.11 makes the waning Moon and Mercury in a malefic's company malefic; a line that calls them malefic says so ("the Moon, waning at your birth, counts as a malefic here (BPHS 3.11)").
- Planets by their English names (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn), the nodes as Rahu and Ketu. Signs by their English names (Aries, Taurus…).
- Houses as ordinals: "the seventh house", "the 7th" only in tables.
- Verse citations as "BPHS 18.1", "Brihat Jataka 20.11". At most one citation per sentence.

## 4. Banned patterns (enforced by the lint)

Words: delve, tapestry, navigate, journey, embark, realm, testament, vibrant, unlock, empower, holistic, cosmic; the phrases "it is important to note", "the universe has"; "not just X but Y" (and "not only … but also"); a triad of adjectives ("warm, loving and generous"); more than one em dash in a sentence. Death and longevity words: death, die, dead, widow, destroy, kill, longevity, long-lived, lifespan, fatal, maraka.

## 5. Shapes

- **Domain summary (one per decision-table row):** 60–120 words. First sentence: what the chart says, in one line. Then the classical reason, then what it means in practice, then the qualifier. No lists.
- **Rule line ("Why?"):** one or two sentences naming the placement ("Jupiter occupies your seventh house") and what the text says of it, with the frame explicit ("the sixth house counted from your lagna", "debilitated there, in the navamsa"). Placeholders: `{graha}`/`{Graha}` and `{lord}`/`{Lord}` are display names ("the Sun") and are never select keys; select on the raw keys `{grahaKey}`, `{lordKey}`, `{dignity}`, `{frame}`, `{houseKind}`, `{nature}`, `{gender}`. A test renders every select with every runtime value and fails when a value meant for a branch falls to `other`.
- **Mixed summaries (MAR-99, PER-99)** are templated from the family verdicts (`{clauses}`: "Your seventh house and Venus speak well for marriage; the lord of your seventh house is under strain"), at most about 70 words, with no filler.
- **Timing line:** one sentence per period, with `{level, select, MD {mahadasha} other {antardasha}}`, `{lord}`, `{start}`, `{end}`, and the direction.
- Every entry carries `id`, `text` (ICU MessageFormat), `status` (`draft` until a human has read it) and `sourceRefs` (`rule:<key>`, `row:<id>`, `verse:<locator>`), each of which must resolve.
