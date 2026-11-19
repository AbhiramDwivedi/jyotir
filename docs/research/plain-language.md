# Plain language for the reading: an audit and a standard

Research note, 18 November 2026. It answers the owner's feedback on the R2 report:

> The verbiage is a little off and hard to understand. Things like 'bears' are repeated and not useful for a novice. We want the language to be simple in all the explanations.
>
> The 'When' is always littered with astrological terms that are hard for a human to understand.

The reader is a novice who knows nothing about Jyotish. The binding rules that follow from this note are in `packages/predict/content/en/STYLE.md` sections 1 and 6. The checks are in `packages/predict/test/lint.ts` (`PLAIN_DOMAINS`). Marriage is the first domain rewritten to the new standard.

## 1. What the reader sees today

I counted the visible layer of the nine review charts in `packages/predict/test/review/__out__/`. That layer is everything outside the "▸" chevrons: the headline, "What this means for you", the When lines, the popular block's first sentence and the "Your placements" list. The counts below come from the reports as they stood before this change (content `0.4.1-r15`). They are totals over all nine charts.

### 1.1 Sentence length

| Domain        | Visible words | Sentences | Average words | Over 25 words | Longest |
| ------------- | ------------- | --------- | ------------- | ------------- | ------- |
| Personality   | 1,355         | 88        | 14.9          | 0             | 24      |
| Career        | 3,536         | 193       | 17.2          | 28            | 44      |
| Wealth        | 3,244         | 186       | 16.2          | 27            | 43      |
| Health        | 3,169         | 179       | 16.4          | 17            | 35      |
| Education     | 3,089         | 177       | 16.2          | 20            | 42      |
| Marriage      | 2,926         | 164       | 16.5          | 24            | 44      |
| Children      | 2,937         | 161       | 16.8          | 29            | 43      |
| Popular block | 234           | 17        | 13.8          | 0             | 18      |
| Placements    | 7,984         | 455       | 17.5          | 46            | 34      |

The averages already sit inside the 15 to 20 words that plain-language guides ask for. The trouble is the long tail. About one sentence in seven runs over 25 words, and almost all of those are When and Now lines. A When line was allowed 35 words a sentence and 75 a line. A Now line runs three or four sentences of 20 to 30 words each.

### 1.2 Words the reader trips on

These counts are per domain over the nine charts. A dash means none.

| Phrase                                  | Career | Wealth | Health | Education | Marriage | Children | Placements |
| --------------------------------------- | ------ | ------ | ------ | --------- | -------- | -------- | ---------- |
| "bears on"                              | 8      | 8      | 8      | 8         | 8        | 8        | -          |
| "bearing" (as a noun)                   | -      | -      | 9      | -         | -        | -        | -          |
| "governs"                               | 5      | 18     | 9      | 9         | 15       | 10       | -          |
| "stretch" (a span of time)              | 41     | 45     | 8      | 37        | 36       | 35       | -          |
| "asks (for) more patience"              | 9      | 17     | -      | -         | 16       | 10       | 3          |
| "counts as / counts for"                | -      | 1      | 9      | -         | -        | -        | 5          |
| "read as / is read"                     | 1      | 1      | -      | 1         | 1        | 1        | 55         |
| "tend(s) to"                            | 66     | 73     | 71     | 72        | 81       | 84       | 126        |
| "marriage / money / children's matters" | -      | 45     | -      | -         | 39       | 56       | -          |
| "Taken together"                        | 3      | -      | -      | 3         | 2        | 5        | -          |
| "settled reading"                       | 3      | -      | -      | -         | 2        | 4        | -          |
| "signs" (meaning evidence, not zodiac)  | 8      | 9      | 8      | 11        | 8        | 9        | 28         |
| "in your chart"                         | 8      | 18     | 9      | 9         | 17       | 16       | 9          |
| "is the planet of / one of the planets" | 27     | 8      | 7      | 14        | 9        | 12       | -          |
| "mahadasha"                             | 35     | 35     | 32     | 33        | 33       | 33       | -          |
| "antardasha"                            | 32     | 35     | 27     | 34        | 32       | 33       | -          |
| planet names in When and Now lines      | 95     | 100    | 84     | 93        | 91       | 93       | 264        |

Personality is the cleanest domain (it has no When lines). Even so, it has 48 "tends to" in 88 sentences.

The owner named "bears". It shows up in three forms:

- the Now line's "Neither period bears specially on marriage matters";
- "The antardasha is the one that bears on marriage matters";
- the summaries' "speaks well for" and "under strain", for example "The Sun (karaka of the self) speaks well of your constitution; your lagna lord is under strain". These sit behind the chevron, but they set the register the plain layer copies.

"Bearing" also means something else in health: "Mercury governs your constitution and bearing in your chart". In one sentence the reader meets "governs", "bearing" in a third sense and "in your chart".

### 1.3 Repetition

The commonest three-word sentence openings in one domain's visible text, over nine charts:

- Career: "a stretch with" ×15, "a stretch that" ×9, "within it, the" ×8, "a supportive stretch" ×7
- Wealth: "a stretch that" ×17, "a stretch with" ×11, "your chart holds" ×8, "which side you" ×8
- Health: "a mixed time" ×13, "health issues may" ×12, "you tend to" ×11
- Marriage: "a stretch that" ×14, "a stretch with" ×13, "venus is the" ×9, "within it, the" ×8, "jupiter governs partnership" ×6
- Children: "a stretch with" ×15, "jupiter is the" ×12, "a stretch that" ×10
- Placements: "you tend to" ×42, "you may be" ×19, "you are read" ×15

Each When line was built from the same three sentences: "the mahadasha of X", then "X governs …" or "X is the planet of …", then "A stretch that/with …". Three such lines in a row read as a form being filled in.

### 1.4 The Now line

Nehru's Now line in the marriage card had 66 words:

> Now: the mahadasha of Ketu, which began 5 years before 1 Jan 1910 and runs until 17 Jan 1912. Within it, the antardasha of Saturn began 20 days before 1 Jan 1910 and runs until 20 Jan 1911. The antardasha is the one that bears on marriage matters. Saturn governs partnership and marriage in your chart. A stretch that asks for more patience in marriage matters: plans may move slowly, and plain talk and steady care tend to help.

The reader has to learn two Sanskrit words, two planets and a nesting rule before reaching the one thing they came for: is this a good time or a hard one? "Began 5 years before 1 Jan 1910" makes them do arithmetic against a date they did not choose (the report's as-of date). The answer sits in the last sentence, behind "A stretch that asks for more patience in marriage matters".

### 1.5 Translationese

- "Bears on", "governs", "speaks well for", "counts as", "is read as" and "under strain" come from English translations of the Sanskrit texts and from astrologers' shop talk. A novice does not use any of them about their own life.
- "Marriage matters", "money matters" and "children's matters" render the Sanskrit _bhāva_ idea of a field of life. In English, "matters" sounds like a court case.
- "Stretch" for a span of time is a coinage of ours. It appeared 36 to 45 times per domain.
- "Signs" meant evidence ("both kinds of sign for marriage"). In a horoscope the reader will hear it as zodiac signs.
- "Taken together", "settled reading" and "the deciding ones" are an analyst's words for weighing evidence. They describe the method, not the reader's life.
- Nominalisations hide the verb. "A stretch that asks for more patience in marriage matters" says something closer to "married life may be slower and harder then".

## 2. What good wording is for this reader

The reader is a curious adult who has never read a horoscope's workings. They want three things in this order: what the chart says about their life, when, and what helps. The guidance below is the common ground of the main plain-language standards.

- **Short sentences, with a hard cap.** The Plain English Campaign's guide _How to write in plain English_ recommends an average of 15 to 20 words a sentence. GOV.UK's style guidance asks for sentences of no more than 25 words. Martin Cutts's _Oxford Guide to Plain English_ gives the same 15 to 20 average. Long sentences cost understanding sharply. The figures usually quoted come from American Press Institute work reported by Ann Wylie: readers understood almost all of an 8-word sentence and well under half of a 40-word one. Those figures are second-hand, so take them as direction, not a measurement.
- **Everyday words and the active voice.** The US federal plain-language guidance (now on digital.gov) says: "Active voice makes it clear who should do what." It also says to "use the strongest, most direct form of the verb possible", which rules out hidden verbs, "a verb converted into a noun". The Plain English Campaign and GOV.UK both keep lists of words to avoid. Each list pairs a formal word with a common one, such as "governs" with "looks after".
- **Address the reader as "you".** Federal guidance, GOV.UK and the Plain English Campaign all ask for this. STYLE.md already requires it.
- **No jargon in the first layer.** GOV.UK asks writers to explain a technical term when they first use it, or not to use it at all. Our chevron design already does this: the technical layer is one click away for readers who want it.
- **A reading grade of 8 or below.** US health-literacy guidance commonly asks for patient material at grade 6 to 8, and GOV.UK aims at a reading age of about nine. Flesch-Kincaid grade 8 is a fair target for an adult reading about their own life. Short sentences and one- and two-syllable words get there.
- **Front-load the answer.** GOV.UK's guidance on how people read online says readers scan the first words of a line. In a When line the first words after the dates should say what the time is like.

A caveat on sources: I could fetch only the digital.gov plain-language pages in this session. The two quotations above come from `digital.gov/guides/plain-language/writing`. The GOV.UK and Plain English Campaign pages moved or returned 404, so their figures are from my knowledge of those guides. Check them against the current pages before quoting them anywhere public.

### 2.1 The targets we adopt

| Measure                                   | Target                          | Checked by                               |
| ----------------------------------------- | ------------------------------- | ---------------------------------------- |
| Words in one visible sentence             | at most 25                      | `plainProblems`                          |
| Average sentence in the paragraph         | at most 20                      | `plainDomainProblems`                    |
| A When or Now line                        | 15 to 40 words                  | `plainTimingProblems`                    |
| "tends to"                                | at most 1 per entry, 3 per card | `plainProblems`, `plainDomainProblems`   |
| The same three-word opening               | at most 3 sentences per card    | `plainDomainProblems`                    |
| Stilted words (section 1.2)               | none                            | `plainProblems` (`STILTED`)              |
| Period, planet, lord or house in When/Now | none                            | `plainTimingProblems`                    |
| Reading grade                             | 8 or below                      | by eye; the length caps carry most of it |

I did not add an automatic reading-grade score. A syllable counter would add code and mostly duplicate what the sentence caps and the word list already catch.

### 2.2 The When line, rebuilt

A When line answers three questions: when, what is it like, what helps. It names no period, no planet and no house. It does not say why; the reason is behind the chevron, where "All periods and their reasons" already lists every period with its planet and verse.

> Before: 1912 to 1932: the mahadasha of Venus. Venus is the planet of affection and married life. A stretch with both support and strain for marriage matters: easier spells and harder ones may come in turns, and steady care through both tends to help. (44 words)
>
> After: 1912 to 1932: a time of ups and downs for married life. Easy spells and hard ones may take turns, so keep up the small kindnesses through both. (28 words)

> Before (Now): the 66-word line in section 1.4.
>
> After: Right now, until 20 Jan 1911: a slower, harder time for married life. Things may take longer than you hope, and patience and honest talk help most. (27 words)

The Now line gives the date the reading changes, not two start dates in "X before date" form. That end date is the one a reader can act on.

## 3. The technical layer behind the chevron

The technical layer keeps the planets, houses, periods and citations. That is its job, and the readers who open it want them. It should still be easier to read than it is now:

- **Gloss a term the first time a card uses it.** STYLE.md section 3 already asks for this, for example "the navamsa (the ninth-division chart)". The audit found it honoured in the rule lines but not in the period reasons, which open with "Antardasha of the Moon within the mahadasha of Jupiter" and gloss nothing.
- **Keep the translators' verbs out of our own sentences.** "Parashara counts it as a weakness" may stand, because it reports the author. "Speaks well for", "is under strain", "bears on" and "governs" in our own summaries should become "favours", "is weak", "affects" and "rules". "Rules" is a standard term in this layer, glossed once as "is the lord of".
- **Keep one citation per sentence and at most 30 words.** Several reasons run over 40 words because they chain "Against it: …; …; and …, which Parashara counts as …" into one sentence. Split them.
- **Keep the period name first in a reason line.** The chevron is where a reader matches a date range to its planet, so "Antardasha of Saturn within the mahadasha of Venus, 1924 to 1928: …" stays as it is.

Phase 2 rewrites the plain layer domain by domain. The technical layer changes only where an entry's `text` uses a word from section 1.2 in our own voice. Those changes ride along with each domain's rewrite and are not a separate pass.
