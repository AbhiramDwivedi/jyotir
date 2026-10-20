# English content style (predict catalogue, `en`)

Licence: CC BY-SA 4.0 (`LICENSE-CONTENT.md`). Applies to every entry under `content/en/`. The content lint (`packages/predict/test/content.test.ts`) enforces the mechanical parts; the rest is for the writer and the human read-through (plan §11).

## 1. The voice

Write as a good traditional horoscope written in English reads: a learned family astrologer explaining your chart to you across the table. Plain, concrete, unhurried, and sure of the texts without being sure of the future.

- **Second person.** "Your seventh house…", "you may find…". Never "the native" (that is the translators' word), never "users" or "individuals".
- **Concrete.** Name the house, the planet and the sign the finding rests on: "Saturn sits in your seventh house", not "a planetary influence affects relationships".
- **Measured.** The texts state results; we state tendencies. One qualifier per claim is enough: "tends to", "is inclined to", "the texts read this as". Do not stack hedges ("may possibly tend to").
- **Conditional where the texts are conditional.** If a verse says "unless in its own sign", the sentence says "unless" too. If a finding is cancelled or outweighed, say so plainly.
- **No fear.** A difficult placement is described as a difficulty to be met, with the reason, never as a threat. No "doom", "curse", "danger", "beware".
- **No therapy-speak and no wellness talk.** No "self-care", "healing journey", "space to grow", "honour your feelings", "energy", "vibration", "manifest". Say what the chart says and stop.
- **No flattery and no sales talk.** No "amazing", "powerful", "unlock", "empower", "transform your life".

## 2. Sensitive subjects (plan §2, binding)

- **Health only as tendencies.** "The texts associate this with a tendency to minor ailments; it is not a diagnosis." Never name a disease as certain, never advise treatment.
- **Never death, widowhood or longevity.** Several verses we cite speak of these (BPHS 18.3, 18.16 "harm to the wife", 18.17, 48.5 "fear of death", 12.5 "long-lived", the maraka houses). The catalogue never renders them. 18.16's _hāni_ becomes "strain in married life". 12.5's _dīrghāyuḥ_ is left out.
- **No event or date predictions.** Timing lines describe a period in which matters of marriage are more active, and whether the texts read it as supportive or testing. They never say "you will marry in 2031". Period dates are the period's bounds and are given as years.
- **Gender.** BPHS 18 is written for a man ("the wife"). Product text says "spouse" by default and uses the ICU `{gender, select, …}` slot only where the reader's gender is known; `other` is always "spouse". The karaka for a woman's chart is an open question (decision-tables.md OQ-DT-3); text never claims more than Venus as the karaka.
- **Popular tradition** (non-classical items such as mangal dosha counted from the Moon and Venus) is always introduced with the label "Popular tradition, not in classical texts" and its precise definition, and is never mixed into a classical paragraph.

## 3. Spelling and terms

- **British/Indian English**, consistently: favourable, honour, colour, behaviour, judgement, recognise, centre, programme, travelling.
- Sanskrit terms in plain roman, no diacritics in product text: lagna, navamsa, dasha, mahadasha, antardasha, karaka, kendra, trikona, vargottama. Explain each once in a short gloss the first time it appears in a paragraph if it is not obvious: "the navamsa (the ninth-division chart)".
- Planets by their English names (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn), the nodes as Rahu and Ketu. Signs by their English names (Aries, Taurus…).
- Houses as ordinals: "the seventh house", "the 7th" only in tables.
- Verse citations as "BPHS 18.1", "Brihat Jataka 20.11". At most one citation per sentence.

## 4. Banned patterns (enforced by the lint)

Words: delve, tapestry, navigate, journey, embark, realm, testament, vibrant, unlock, empower, holistic, cosmic; the phrases "it is important to note", "the universe has"; "not just X but Y" (and "not only … but also"); a triad of adjectives ("warm, loving and generous"); more than one em dash in a sentence. Death and longevity words: death, die, dead, widow, destroy, kill, longevity, long-lived, lifespan, fatal, maraka.

## 5. Shapes

- **Domain summary (one per decision-table row):** 60–120 words. First sentence: what the chart says, in one line. Then the classical reason, then what it means in practice, then the qualifier. No lists.
- **Rule line ("Why?"):** one or two sentences naming the placement ("Jupiter occupies your seventh house") and what the text says of it. Placeholders: `{graha}` the planet the finding rests on, `{lord}` the house lord, `{frame, select, lagna {…} moon {…} other {…}}` where the house is counted from (the lagna, the Moon, the navamsa), `{gender, select, …}` for the spouse word.
- **Timing line:** one sentence per period, with `{level, select, MD {mahadasha} other {antardasha}}`, `{lord}`, `{start}`, `{end}`, and the direction.
- Every entry carries `id`, `text` (ICU MessageFormat), `status` (`draft` until a human has read it) and `sourceRefs` (`rule:<key>`, `row:<id>`, `verse:<locator>`), each of which must resolve.
