# Remedies (upāya, graha śānti) in BPHS: research and staged plan

Research note, stage 1. Retrieved 2026-11-14. This note contains no code and no rule content. Its companion, [`remedies-popular.md`](remedies-popular.md), covers popular remedies such as gemstone retail lists, Lal Kitab and "wear X in dasha Y". This note does not cover that topic.

## 0. Summary

BPHS contains 108 remedy passages by the count used here (§1.3). Most of them sit in two places. The antardaśā chapters 52-60 end almost every sub-period with a remedy, and chapters 83-96 prescribe śānti rites for curses and for inauspicious births. Chapter 84 is the general rite for propitiating the nine grahas.

BPHS does tie remedies to the running period. In chapters 52-60, 78 of the 81 mahādaśā/antardaśā pairs carry a remedy, and almost all of them apply only when the antardaśā lord rules the 2nd or 7th house or is otherwise afflicted. Chapter 47 adds two mahādaśā remedies, and chapters 49 and 65 add a general instruction to perform śānti in a malefic's period.

BPHS never prescribes wearing a gemstone for any graha. It names a gem for one graha only, as a signification (3.42, sapphire for Ketu). The gems that appear elsewhere in BPHS are gifts, not things to wear. No classical text checked here prescribes per-graha gems for remedial wearing (§5).

Every chapter.verse reference below was confirmed against a Sanskrit e-text. **None was confirmed against Santhanam's printed translation.** Section 1 explains why and what that means.

## 1. Sources, numbering and how each reference was checked

### 1.1 Which text the references use

`docs/spec/sources.md` fixes the project's BPHS locator scheme as the Sanskrit e-text B1 (`sanskrit/raw_etexts@1ee0342b`, 97 chapters), with its own chapter.verse numbering. Plan §2 makes copyrighted translations, Santhanam included, cross-checks only, "read through legitimate lending", and rules out pirated scans. This note follows that rule, so the references below are e-text references. Santhanam's numbering is recorded where a source showed it.

I could not fetch B1 in this session. A project hook blocks every command that names a GitHub host. Instead I read the same text on enjoylearningsanskrit.com (ELS), at `https://enjoylearningsanskrit.com/scriptures/parashara/chapter-N`. ELS is the same e-text as B1, with the same numbering. Verses 48.1 and 48.2 on ELS match B1 as quoted in `research-M6a-verses.md` §9.1 character for character, including B1's typos `गशाकाले` and `सत्कीति`. Both texts have 97 chapters.

ELS states no edition and no editor. Its footer reads "All rights reserved to enjoylearningsanskrit.com 2012-2026". Its English glosses are therefore not used here, and its files must not be copied into the repository. The Sanskrit text itself is public domain.

ELS was read through the WebFetch tool, which passes each page through a summarising model. For every verse cited below I saw the key Sanskrit words of the prescription. For the verses quoted in full in this note, I saw the whole verse. Whether a chapter has no further remedy rests on the summariser's reading of the whole page. Stage 2 (§7.1) must re-read each chapter in the raw text.

### 1.2 Santhanam and G.C. Sharma numbering

The brief suggested an archive.org scan of Santhanam's BPHS (`archive.org/download/BPHSEnglish/`). I did not open it. Ranjan Publications still sells Santhanam's translation, and nothing on that upload shows it is authorised, so plan §2 rules it out. Consequently no reference here is confirmed against Santhanam's printed text.

Two secondary sources bear on Santhanam's numbering:

- A chapter list of Santhanam's 1984 translation on Bharatpedia (`en.bharatpedia.org/wiki/Brihat_Parashara_Hora_Shastra`) gives these titles. Ch. 47 is "Effects of Dasas", 52-60 are the antardaśā chapters from the Sun to Venus, and 83 is "Effects of curses in the previous birth". Ch. 84 is "Remedial measures to obtain relief from the malevolence of the planets", and 85-96 are the inauspicious-birth remedy chapters. Each title matches the content of the same e-text chapter. I take Santhanam's **chapter** numbers to equal the e-text's for every chapter cited here. That is an inference from a secondary list.
- barbarapijan.com quotes an English BPHS that names no translator, but its wording matches the phrasing usually attributed to Santhanam ("Durga Saptashati Path", "Adhitya Hridaya Path"). It gives verse ranges for chapters 56 and 57. Those ranges agree with the e-text at 56.6-7, 56.18-19, 56.79-80, 57.6-7, 57.14-15 and 57.53-54. This is weak evidence that the **verse** numbers agree too, for those two chapters only.

I found no source for G.C. Sharma's (Sagar Publications) numbering. Every Sharma locator is **unconfirmed**.

### 1.3 How passages are counted

A passage is one verse, or a run of adjacent verses, that prescribes one remedy for one condition. On that count:

| Location                                | Passages                           |
| --------------------------------------- | ---------------------------------- |
| Ch. 44 (longevity), 44.13               | 1                                  |
| Ch. 47 (mahādaśā effects)               | 2                                  |
| Ch. 49 (Kālacakra daśā), 49.36          | 1                                  |
| Ch. 52-60 (antardaśās)                  | 79 (78 pairs; Moon-Saturn has two) |
| Ch. 65 (rāśi daśā results), 65.32       | 1                                  |
| Ch. 72 (samudāya aṣṭakavarga), 72.11-28 | 1 block                            |
| Ch. 83 (curses and loss of children)    | 11                                 |
| Ch. 84 (graha śānti)                    | 1 chapter-long rite                |
| Ch. 86-96 (inauspicious births)         | 11                                 |
| **Total**                               | **108**                            |

Chapter 85 (four verses) only announces that śānti brings welfare (85.4) and is not counted. Chapter 97, the closing summary, names "the procedure of each śānti" as a topic (97.23-24) and prescribes nothing.

Chapters 1-43, 45-46, 50-51, 61-64, 66-71 and 73-82 contain no remedy prescription. A sub-agent swept them on ELS. On ELS, chapters 67, 68 and 69 show only 5, 6 and 4 verses, so they may be truncated there. Stage 2 must re-check them in B1.

## 2. General graha propitiation: chapter 84 (graha śānti)

Chapter 84 has 27 verses. Maitreya asks for the worship procedure "for pacifying the faults of the grahas" (`ग्रहाणां दोषशान्त्यर्थं`, 84.1). The chapter gives one rite, a graha yajña for all nine grahas. A person seeking peace, prosperity, long life or nourishment performs it (84.3). The chapter closes with the rule that a graha which is badly placed for someone should be worshipped with care (84.26). Its last verse says people rise and fall by the grahas, so the grahas are most worthy of worship (84.27).

Confirmed on ELS: 84.1, 84.3, 84.4, 84.17-21, 84.22-27. Verses 84.17-20 and 84.25 were read in full.

| Graha   | Image material (84.4) | Mantra opening (84.17-18) | Japa count (84.19-20) | Samidh (84.21) | Dakṣiṇā (84.25) |
| ------- | --------------------- | ------------------------- | --------------------- | -------------- | --------------- |
| Sun     | copper                | `आकृष्णेन`                | 7,000                 | arka           | cow (dhenu)     |
| Moon    | crystal (sphaṭika)    | `इमं देवा`                | 11,000                | palāśa         | conch           |
| Mars    | red sandalwood        | `अग्निर्मूर्धा`           | 10,000                | khadira        | ox (anaḍvān)    |
| Mercury | gold                  | `उद्बुध्यस्व`             | 9,000                 | apāmārga       | gold            |
| Jupiter | gold                  | `बृहस्पते`                | 19,000                | pippala        | cloth           |
| Venus   | silver                | `अन्नात् परिश्रुतः`       | 16,000                | udumbara       | horse           |
| Saturn  | iron                  | `शन्नो देवीः`             | 23,000                | śamī           | black cow       |
| Rahu    | lead                  | `कया नश्चित्रः`           | 18,000                | dūrvā          | iron            |
| Ketu    | bell-metal (kāṃsya)   | `केतुं कृण्वन्`           | 17,000                | kuśa           | goat            |

The chapter also gives the following:

- The image may instead be drawn on cloth in the graha's colour (84.5).
- Each graha has an iconography: posture, number of arms, weapons and vehicle (84.6-13). All the images wear crowns (84.14).
- Worshippers offer cloth of the graha's colour, scent, lamp, bali and guggulu incense (84.15), and whatever substance and food each graha likes (84.16).
- The homa uses 108 or 28 oblations per graha, with the samidh dipped in honey and ghee, or in curd or milk (84.22).
- Food offerings follow the planetary order (84.23). Brahmins are fed according to capacity (84.24).

What chapter 84 does not say:

- It does not mention gems as remedies. The only gem word is a simile, Saturn's lustre "like indranīla" (84.11). Crystal appears only as an image material (84.4).
- It does not tie the rite to any daśā, antardaśā or transit. Its only trigger is a graha "badly placed" for the person (`दुःस्थः`, 84.26), which it does not define.
- It does not say how long the japa takes, who performs it, or that any result is guaranteed.

The japa counts are coded word-numerals, read in the planetary order that 84.20 states (`क्रमादर्कादिखेटानां`). Sapta is 7, rudra 11, diś 10, nanda 9, navacandra 19 and nṛpa 16. Tripakṣa is 23, read right to left (pakṣa 2, tri 3). Aṣṭacandra is 18 and saptacandra 17. Each is multiplied by a thousand (`सहस्रघ्नाः`, 84.20). See judgement call J4.

## 3. Remedies tied to periods

### 3.1 Answer to item 2

Yes. BPHS ties remedies to the running antardaśā lord in chapters 52-60, where 78 of the 81 mahādaśā/antardaśā pairs end with a remedy. The remedy almost always applies only when that antardaśā lord rules the 2nd or 7th house, or (for Rahu and Ketu) occupies the 2nd or 7th, or is otherwise afflicted. BPHS also ties two remedies to the mahādaśā lord itself (47.26 for the Moon, 47.88-89 for Venus). It gives a general rule to perform śānti in a malefic's daśā at 49.36 (Kālacakra daśā) and 65.32 (rāśi daśā results).

The three pairs without a remedy are Mars-Ketu (54.48-54), Venus-Moon (60.20-29) and Venus-Mars (60.30-35). Verses 54.54 and 60.35 do name trouble under a 2nd/7th lord, but no remedy follows.

### 3.2 Mahādaśā remedies (chapter 47)

| Ref      | Mahādaśā | Condition in the text                                          | Remedy                                                            |
| -------- | -------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| 47.26    | Moon     | Moon badly placed (`दुःस्थे`) but strong; some bodily dullness | śānti (`शान्त्या तत्र शुभं दिशेत्`)                               |
| 47.88-89 | Venus    | Venus lord of the 2nd and 7th; bodily affliction (47.88)       | japa of Rudra or Tryambaka; gift of a white cow and a she-buffalo |

The summariser judged 47.86-87, which mention temple building and gifts of food, to be results of the daśā rather than prescriptions.

### 3.3 Antardaśā remedies (chapters 52-60)

"2/7 lord" means the verse makes the antardaśā lord the lord of the 2nd and 7th (`द्वितीयद्यूननाथे`), or uses a near variant. J1 records how this note reads that phrase. Most such verses warn of "untimely death" (`अपमृत्यु`) or bodily trouble. The table names the condition, not the warning (see J7). "[re-check]" marks a pair where I saw the remedy verse but not the verse that sets its condition.

"White cow and she-buffalo" renders `श्वेतां गां महिषीं दद्यात्`. The text has no word for "or" (see J5).

| MD      | AD      | Ref      | Condition in the text                                      | Remedy                                                                                               |
| ------- | ------- | -------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Sun     | Sun     | 52.2-3   | Sun 2/7 lord                                               | Mṛtyuñjaya japa; śānti pleasing the Sun                                                              |
| Sun     | Moon    | 52.14    | 2/7 lord                                                   | white cow and she-buffalo; śānti                                                                     |
| Sun     | Mars    | 52.21-22 | Mars weak or debilitated; 2/7 lord                         | japa and gift (`सुब्रह्मजपदानं`, reading uncertain); release of a bull (vṛṣotsarga); śānti           |
| Sun     | Rahu    | 52.30-31 | Rahu in the 2nd [re-check]                                 | Durgā japa; goat; black cow and she-buffalo                                                          |
| Sun     | Jupiter | 52.39    | Adverse results of 52.37-38 [re-check]                     | gold; japa of one's chosen deity; tawny (kapilā) cows                                                |
| Sun     | Saturn  | 52.46-47 | 2/7 lord                                                   | black cow and she-buffalo; Mṛtyuñjaya japa; goat                                                     |
| Sun     | Mercury | 52.56-57 | 7th lord in the 2nd [re-check]                             | Viṣṇu-sahasranāma; gift of food; silver image                                                        |
| Sun     | Ketu    | 52.64    | 2/7 lord                                                   | Durgā japa; goat                                                                                     |
| Sun     | Venus   | 52.72-73 | Venus joined with the 8th/12th (`रन्ध्ररिष्फसमायुक्ते`)    | Mṛtyuñjaya japa; white cow and she-buffalo                                                           |
| Moon    | Moon    | 53.5-6   | 2/7 lord joined with the 8th/12th lord                     | white cow and she-buffalo                                                                            |
| Moon    | Mars    | 53.12    | 7th lord in the 2nd, 8th lord in the 8th [re-check]        | worship of a brahmin                                                                                 |
| Moon    | Rahu    | 53.20-21 | 2/7                                                        | Rudra japa; goat                                                                                     |
| Moon    | Jupiter | 53.31    | 2/7 lord                                                   | Śiva-sahasranāma; gold                                                                               |
| Moon    | Saturn  | 53.35    | Saturn in the 6th, 8th or 12th, debilitated, or in the 2nd | at the start of the bhukti, bathe at a tīrtha and take darśana                                       |
| Moon    | Saturn  | 53.37-38 | 2/7/8 affliction                                           | Mṛtyuñjaya japa; black cow and she-buffalo                                                           |
| Moon    | Mercury | 53.46    | 2/7 lord                                                   | goat; Viṣṇu-sahasranāma                                                                              |
| Moon    | Ketu    | 53.52    | none stated in the verse [re-check]                        | Mṛtyuñjaya japa                                                                                      |
| Moon    | Venus   | 53.63-64 | 2/7 lord                                                   | Rudra japa; white cow and silver                                                                     |
| Moon    | Sun     | 53.69-70 | 2/7 lord                                                   | Śiva pūjā                                                                                            |
| Mars    | Mars    | 54.7     | "those faults" of 54.1-6 [re-check]                        | Rudra japa; bull                                                                                     |
| Mars    | Rahu    | 54.14    | [re-check]                                                 | worship of the nāgas; feeding gods and brahmins; Mṛtyuñjaya japa                                     |
| Mars    | Jupiter | 54.22    | 2/7 lord                                                   | Śiva-sahasranāma                                                                                     |
| Mars    | Saturn  | 54.35    | [re-check]                                                 | Mṛtyuñjaya japa                                                                                      |
| Mars    | Mercury | 54.47    | [re-check]                                                 | horse; Viṣṇu-sahasranāma                                                                             |
| Mars    | Ketu    | 54.48-54 |                                                            | **no remedy**                                                                                        |
| Mars    | Venus   | 54.63    | 2/7 lord                                                   | white cow and she-buffalo                                                                            |
| Mars    | Sun     | 54.69    | fear for children                                          | śānti                                                                                                |
| Mars    | Moon    | 54.76    | bodily dullness, distress                                  | Durgā and Lakṣmī japa; white cow and she-buffalo                                                     |
| Rahu    | Rahu    | 55.7     | 2/7 lord [re-check]                                        | śānti                                                                                                |
| Rahu    | Jupiter | 55.19-20 | 2/7 lord                                                   | gold image; Śiva pūjā; śānti                                                                         |
| Rahu    | Saturn  | 55.29    | 2/7 lord                                                   | black cow and she-buffalo                                                                            |
| Rahu    | Mercury | 55.39    | 2/7 lord                                                   | Viṣṇu-sahasranāma                                                                                    |
| Rahu    | Ketu    | 55.45    | 2/7 lord                                                   | goat                                                                                                 |
| Rahu    | Venus   | 55.59    | none stated in the verse [re-check]                        | Durgā and Lakṣmī japa                                                                                |
| Rahu    | Sun     | 55.67    | 2/7 lord                                                   | salutation and śānti to the Sun                                                                      |
| Rahu    | Moon    | 55.74-75 | 2/7 lord                                                   | white cow and she-buffalo to a brahmin                                                               |
| Rahu    | Mars    | 55.83    | 2/7 lord                                                   | bull and cow                                                                                         |
| Jupiter | Jupiter | 56.6-7   | fault of the 7th lord                                      | Śiva-sahasranāma; Rudra japa; cow                                                                    |
| Jupiter | Saturn  | 56.18-19 | Saturn lord of the 2nd and 7th                             | Viṣṇu-sahasranāma; black cow and she-buffalo                                                         |
| Jupiter | Mercury | 56.30-31 | 2/7 lord                                                   | Viṣṇu-sahasranāma                                                                                    |
| Jupiter | Ketu    | 56.37-38 | 2/7 lord                                                   | goat; Mṛtyuñjaya japa; śānti                                                                         |
| Jupiter | Venus   | 56.48-50 | 2/7 lord                                                   | śānti; white cow and she-buffalo                                                                     |
| Jupiter | Sun     | 56.56-57 | 2/7 lord                                                   | Āditya-hṛdaya                                                                                        |
| Jupiter | Moon    | 56.63-64 | 2nd and 6th lord, as read [re-check]                       | Durgā pāṭha                                                                                          |
| Jupiter | Mars    | 56.70-71 | 2/7 lord                                                   | bull                                                                                                 |
| Jupiter | Rahu    | 56.79-80 | Rahu in the 2nd or 7th                                     | Mṛtyuñjaya japa; goat                                                                                |
| Saturn  | Saturn  | 57.6-7   | 2/7 lord                                                   | Mṛtyuñjaya japa                                                                                      |
| Saturn  | Mercury | 57.14-15 | 2/7 lord                                                   | Viṣṇu-sahasranāma; gift of food                                                                      |
| Saturn  | Ketu    | 57.21-23 | Ketu in the 2nd or 7th                                     | goat                                                                                                 |
| Saturn  | Venus   | 57.35-36 | 2/7 lords afflicted                                        | Durgā japa; white cow and she-buffalo                                                                |
| Saturn  | Sun     | 57.42    | 2/7 lord                                                   | worship of the Sun                                                                                   |
| Saturn  | Moon    | 57.52-54 | 2/7 lord                                                   | sesame homa; jaggery, ghee and curd-rice; white cow and she-buffalo                                  |
| Saturn  | Mars    | 57.61-62 | 7th/8th lord, or in the 2nd                                | śānti homa; bull                                                                                     |
| Saturn  | Rahu    | 57.69-70 | with the 2/7 lords                                         | Mṛtyuñjaya; goat; bull                                                                               |
| Saturn  | Jupiter | 57.81-82 | 2/7 lord                                                   | Śiva-sahasranāma; gold                                                                               |
| Mercury | Mercury | 58.5     | [re-check]                                                 | Viṣṇu-sahasranāma                                                                                    |
| Mercury | Ketu    | 58.11-12 | 2/7 lord                                                   | goat                                                                                                 |
| Mercury | Venus   | 58.18-19 | 2/7 lord                                                   | Durgā japa                                                                                           |
| Mercury | Sun     | 58.25    | 2/7 lord                                                   | śānti                                                                                                |
| Mercury | Moon    | 58.33-35 | 2/7 lord                                                   | Durgā japa; clothes                                                                                  |
| Mercury | Mars    | 58.45-46 | 2/7 lord                                                   | cow; Mṛtyuñjaya japa                                                                                 |
| Mercury | Rahu    | 58.53-55 | Rahu in the 2nd or 7th                                     | Durgā and Lakṣmī japa; white cow and she-buffalo                                                     |
| Mercury | Jupiter | 58.65-66 | in the 2nd or 7th                                          | Śiva-sahasranāma; cows, land and gold                                                                |
| Mercury | Saturn  | 58.71-72 | 2/7 lord                                                   | Mṛtyuñjaya japa; black cow and she-buffalo                                                           |
| Ketu    | Ketu    | 59.5-6   | Ketu in the 8th/12th with the 2/7 lords                    | Durgā japa; Mṛtyuñjaya japa                                                                          |
| Ketu    | Venus   | 59.15    | 2/7 lord                                                   | Durgā japa; white cow and she-buffalo                                                                |
| Ketu    | Sun     | 59.23-24 | 2/7 lord                                                   | śānti; gold and a cow                                                                                |
| Ketu    | Moon    | 59.35-36 | 8th lord with the 2/7 lords                                | śānti; rites pleasing the Moon                                                                       |
| Ketu    | Mars    | 59.43-44 | 2/7 lord                                                   | bull                                                                                                 |
| Ketu    | Rahu    | 59.50    | Rahu in the 2nd or 7th                                     | Durgā japa                                                                                           |
| Ketu    | Jupiter | 59.59-60 | 2/7 lord                                                   | Śiva-sahasranāma; Mahāmṛtyuñjaya                                                                     |
| Ketu    | Saturn  | 59.66-68 | 2/7 lord                                                   | sesame homa; black cow and she-buffalo                                                               |
| Ketu    | Mercury | 59.78-79 | 2/7 lord                                                   | Viṣṇu-sahasranāma                                                                                    |
| Venus   | Venus   | 60.11    | 2/7 lord badly placed                                      | Durgā japa; a bow (dhanu)                                                                            |
| Venus   | Sun     | 60.19    | Sun 7th lord                                               | rites pleasing the Sun                                                                               |
| Venus   | Moon    | 60.20-29 |                                                            | **no remedy**                                                                                        |
| Venus   | Mars    | 60.30-35 |                                                            | **no remedy**                                                                                        |
| Venus   | Rahu    | 60.44    | 2/7                                                        | Mṛtyuñjaya japa                                                                                      |
| Venus   | Jupiter | 60.51    | 2/7 lord                                                   | Mahāmṛtyuñjaya                                                                                       |
| Venus   | Saturn  | 60.57-59 | 2/7 lord                                                   | sesame homa; Mṛtyuñjaya japa or Caṇḍī pāṭha, done personally or through a brahmin, as one can afford |
| Venus   | Mercury | 60.66    | 7th lord                                                   | Viṣṇu-sahasranāma                                                                                    |
| Venus   | Ketu    | 60.73-74 | 2/7 lord                                                   | Mṛtyuñjaya japa; goat; śānti pleasing Venus                                                          |

Two patterns run through the table. The deity follows the antardaśā lord. Mercury gets Viṣṇu-sahasranāma, Jupiter gets Śiva-sahasranāma and gold, the Sun gets Sun worship or the Āditya-hṛdaya, and the Moon, Venus, Rahu and Ketu mostly get Durgā (sometimes with Lakṣmī). Mṛtyuñjaya japa appears whenever the text warns of untimely death. The gifts also follow the antardaśā lord, and several match the chapter 84 dakṣiṇā: a bull for Mars, a black cow for Saturn and a goat for Ketu. Others do not match. The Moon gets a white cow and she-buffalo here but a conch in 84.25.

What these chapters do not say:

- They give no remedy for a well-placed antardaśā lord. The good-result verses have none.
- They give no japa counts, timings or durations, except "at the start of the bhukti" (53.35) and "as one can afford" (60.59).
- They do not mention gems.
- They give no remedy for the pratyantardaśā (chapter 61 has none).

### 3.4 Other period and condition remedies

| Ref      | Condition                                                     | Remedy                                                                                                                                                                                                                                                                                |
| -------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 44.13    | danger to a child from the father's or mother's fault         | protection of the child by japa, homa, medical treatment and the like                                                                                                                                                                                                                 |
| 49.36    | in a malefic's Kālacakra daśā                                 | śānti, unspecified                                                                                                                                                                                                                                                                    |
| 65.32    | in a malefic's daśā (rāśi daśā results)                       | śānti "according to rule", unspecified                                                                                                                                                                                                                                                |
| 72.11-28 | samudāya aṣṭakavarga rekhā counts in a month, or certain ages | graded gifts by count, among them 20 palas of gold and two sesame mounds (7 rekhās), a camphor balance (8), a chariot with four horses (9), armour set with vajra (10, a gift), a gold Moon image (11), land (12) and gold images; śānti and Gaṇeśa worship; Śrī-sūkta japa; Sun homa |

## 4. Remedies tied to curses and to the circumstances of birth

### 4.1 Chapter 83: curses held to cause loss of children

Each remedy answers a curse that a chart combination indicates. The full verse content was seen through the sub-agent's summary only.

| Ref        | Curse                    | Remedy, in brief                                                                                                                                                                       |
| ---------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 83.17-19   | serpent (sarpa)          | serpent worship; a gold serpent image; gifts of cows, land, sesame and gold, as one can afford                                                                                         |
| 83.31-32   | ancestors (pitṛ)         | śrāddha at Gayā; feeding brahmins; kanyā-dāna; a cow                                                                                                                                   |
| 83.47-49   | a general planetary yoga | a full śānti; bath at Setu; a lakh of Gāyatrī japa; silver graha images; feeding brahmins; 1,008 circumambulations of the aśvattha                                                     |
| 83.62-63   | a brother                | hearing the Harivaṃśa; the cāndrāyaṇa vow; planting an aśvattha; ten cows and land                                                                                                     |
| 83.69      | a maternal uncle         | installing a Viṣṇu image; digging wells, ponds and tanks [uncertain reading]                                                                                                           |
| 83.70      | general                  | śānti                                                                                                                                                                                  |
| 83.79-80   | a brahmin                | cāndrāyaṇa; three brahmakṛcchra vows; a bow; five gems with gold as a gift; feeding brahmins                                                                                           |
| 83.93-94   | a wife                   | kanyā-dāna, or a Viṣṇu-Lakṣmī image; a gold bed, ten cows, ornaments and clothes to a brahmin couple                                                                                   |
| 83.106-107 | a ghost (preta)          | śrāddha at Gayā; Rudra abhiṣeka; a Brahmā image; a cow, a silver vessel and a sapphire (nīlamaṇi) as gifts                                                                             |
| 83.109-110 | by graha                 | Śiva worship for Mercury or Venus; mantra, yantra and medicine for Jupiter or the Moon; kanyā-dāna for Rahu; praise of Hari for the Sun; a cow for Ketu; Rudra japa for Mars or Saturn |
| 83.111     | closing                  | hearing the Harivaṃśa with devotion                                                                                                                                                    |

### 4.2 Chapters 85-96: births under inauspicious circumstances

| Ch. | Circumstance (Santhanam's chapter title, via Bharatpedia) | Remedy, in brief                                                                                                                                                                                                                                | Gem?                                             |
| --- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 85  | inauspicious births in general                            | 85.4 promises a remedy only                                                                                                                                                                                                                     | no                                               |
| 86  | amāvāsyā (new moon)                                       | kalaśa with tree leaves, roots and five gems (`पंचरत्नानि`, unnamed, 86.3); gold or silver Sun and Moon images; homa; abhiṣeka 108 or 28 times; gold, silver and a black cow as dakṣiṇā                                                         | five unnamed gems placed in the kalaśa, not worn |
| 87  | kṛṣṇa caturdaśī, sixth part of the tithi                  | gold Śiva image of one karṣa or less; Tryambaka worship; Varuṇa and other Vedic mantras; Puruṣa-sūkta; abhiṣeka of Śiva; graha pūjā; homa of 108 or 28 with sesame, black gram and mustard; abhiṣeka of the child and parents; feeding brahmins | no                                               |
| 88  | bhadrā (viṣṭi), vyatīpāta and similar yogas               | śānti; worship of the gods and grahas; Śiva abhiṣeka; a ghee lamp in a Śiva temple; circumambulating the aśvattha; Viṣṇu homa; feeding brahmins                                                                                                 | no                                               |
| 89  | the same nakṣatra as a father or brother                  | nakṣatra image on a kalaśa; 108 oblations; abhiṣeka; dakṣiṇā; feeding brahmins                                                                                                                                                                  | no                                               |
| 90  | saṅkrānti (solar ingress)                                 | navagraha yajña; grain heaps; kalaśas; Sun and Moon images; Tryambaka and Mṛtyuñjaya japa (1,008, 108 or 28); homa; abhiṣeka; feeding brahmins                                                                                                  | no                                               |
| 91  | solar or lunar eclipse                                    | gold Sun image, silver Moon image or lead Rahu image; worship with the 84.17-18 mantras (`आकृष्णेन`, `इमं देवा`, `कया नः`); arka, palāśa and dūrvā samidh; abhiṣeka; feeding brahmins                                                           | no                                               |
| 92  | gaṇḍānta of tithi, nakṣatra or lagna                      | the father does not see the child until the śānti; a bull, a bow or gold by gaṇḍānta type; abhiṣeka; homa; feeding brahmins                                                                                                                     | no                                               |
| 93  | abhukta mūla                                              | gold image of the nakṣatra deity; kalaśas; homa of 108 or 100; Tryambaka japa; abhiṣeka; a milch cow; feeding brahmins                                                                                                                          | no                                               |
| 94  | jyeṣṭhā gaṇḍānta                                          | gold Indra image; Indra-sūkta and Mṛtyuñjaya; one to three cows by nakṣatra; a cow at a daughter's marriage                                                                                                                                     | no                                               |
| 95  | a daughter after three sons (and the reverse)             | graha yajña; gold images; Rudra and Śānti sūktas; homa of 1,008, 100 or 28; abhiṣeka; feeding brahmins                                                                                                                                          | no                                               |
| 96  | abnormal deliveries                                       | śānti; worship of Brahmā, Viṣṇu, Maheśa and the grahas; homa                                                                                                                                                                                    | no                                               |

These chapters also contain instructions that are harmful or unlawful today. Chapter 93 opens with abandoning the child, or the father not seeing the child's face for eight years (93.2). Chapter 96 tells the reader to give away the woman or animal concerned (96.5, 96.8). Chapter 83 prescribes kanyā-dāna as a gift. J8 records how the product handles these.

## 5. Other classical texts, and gems

### 5.1 Gems: what the texts actually say

| Text                         | Locator                                                                            | What it says                                                                                                                                                                                                                      | Remedial wearing?                                                         | Confirmed by                                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| BPHS                         | 3.42                                                                               | lead is Rahu's metal; nīlamaṇi (sapphire) is Ketu's                                                                                                                                                                               | no: a signification, with no instruction                                  | ELS, verse quoted in full                                                                                                                   |
| BPHS                         | 3.43-44                                                                            | cloth colours per graha                                                                                                                                                                                                           | no                                                                        | ELS                                                                                                                                         |
| BPHS                         | 83.80, 83.107, 86.3                                                                | five unnamed gems or a sapphire, given as gifts or placed in a kalaśa                                                                                                                                                             | no                                                                        | ELS via sub-agent (83), ELS (86)                                                                                                            |
| BPHS                         | 84                                                                                 | no gem; indranīla only as a simile for Saturn's lustre (84.11)                                                                                                                                                                    | no                                                                        | ELS                                                                                                                                         |
| Bṛhat Saṃhitā                | ch. 80 (ratna-parīkṣā), Iyer 1884 translation on wisdomlib                         | a good gem brings the king prosperity and a bad one misery (80.1); good diamonds protect kings from lightning, poison and enemies, and bad ones ruin the wearer (80.18)                                                           | gems are worn, but **no verse links a gem to a graha, a chart or a daśā** | wisdomlib (Iyer 1884, public domain)                                                                                                        |
| Bṛhat Saṃhitā                | ch. 81-83                                                                          | not read                                                                                                                                                                                                                          |                                                                           | unconfirmed                                                                                                                                 |
| Garuḍa Purāṇa                | Dutt 1908, ch. LXVIII (ratna-parīkṣā)                                              | gems arose from the demon Vala's body; a flawless diamond brings long life and children and wards off snakes and poison; diamond colours are assigned to deities, including the Sun as a god                                      | wearing for general welfare; **no graha link**                            | wisdomlib (Dutt 1908)                                                                                                                       |
| Garuḍa Purāṇa                | Dutt 1908, ch. CI ("Propitiation of malignant planets", Yājñavalkya's graha śānti) | Dutt's English says the malefic grahas "entail the wearing of" copper, bell-metal, crystal, red sandalwood, gold, silver, iron and lead                                                                                           | see J6: the same list is the image material of BPHS 84.4                  | wisdomlib (English only; Sanskrit not seen)                                                                                                 |
| Phaladīpikā                  | ch. 2.1-5                                                                          | significations: pearl for the Moon (2.2); copper and gold for the Sun (2.1)                                                                                                                                                       | no                                                                        | siva.sh (Sanskrit)                                                                                                                          |
| Jātaka Pārijāta (attributed) | locator unknown                                                                    | the verse `माणिक्यं दिननायकस्य …` pairs ruby with the Sun, pearl with the Moon, coral with Mars, emerald with Mercury, pushparāga with Jupiter, diamond with Venus, sapphire with Saturn, gomeda with Rahu and vaidūrya with Ketu | as quoted, it lists associations and gives no instruction to wear         | vijayajyoti.com quotes the verse without a locator. **Attribution and locator unconfirmed**; no JP e-text is accessible (`sources.md` §1.5) |

So no classical text checked here prescribes wearing a graha's gem as a remedy. The nine-gem list exists as a set of associations. The step from "the Sun's gem is ruby" to "wear a ruby to strengthen the Sun" appears in none of the texts read. Whether some later text makes that step is a question for `remedies-popular.md`.

### 5.2 Other texts on remedies

| Text                                                 | Result                                                                                                                                                                                                                   | Status         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| Phaladīpikā                                          | Only ch. 2.1-5 was read; it contains no remedy. The rest was not searched                                                                                                                                                | partly checked |
| Sārāvalī, Jātaka Pārijāta, Uttara Kālāmṛta           | No e-text accessible (`sources.md` §1.4, §1.5, §1.7)                                                                                                                                                                     | not checked    |
| Bṛhajjātaka                                          | GRETIL copy reachable only through GitHub, which a hook blocks                                                                                                                                                           | not checked    |
| Muhūrta Cintāmaṇi                                    | B1-style e-text on GitHub, which a hook blocks                                                                                                                                                                           | not checked    |
| Yājñavalkya Smṛti, ācāra-adhyāya graha-śānti section | BPHS 84 runs parallel to it. 84.4 and the Garuḍa ch. CI list share the same nine materials in the same order, and the mantras of 84.17-18 are the standard Vedic graha mantras. The Yājñavalkya verses were **not seen** | unconfirmed    |

None of these texts adds a sourced remedy to this note. Stage 2 should read Bṛhajjātaka and Muhūrta Cintāmaṇi once GitHub access is allowed.

## 6. Judgement calls

These decisions come from the texts. Each says why.

**J1. "Lord of the 2nd and 7th" means the lord of either house.** The compound `द्वितीयद्यूननाथ` could mean one graha that owns both houses. Only Venus for an Aries lagna and Mars for a Libra lagna do that, so that reading would make most of these verses nearly empty. BPHS 44.2-3 makes the 2nd and 7th the māraka houses and names "their two lords" (`तयोरीशौ`) as marakas, each in its own right (confirmed on ELS). Several verses also write the two houses separately (`द्वितीयसप्तमाधीशे`, 59.23). I read the phrase as "a lord of the 2nd or of the 7th". Where a verse puts Rahu or Ketu "in" the 2nd or 7th (`द्वितीयसप्तमस्थे`), the condition is placement, because the nodes own no sign in this project's conventions.

**J2. A remedy applies only when its own condition holds.** The remedy verses end with `तद्दोषपरिहारार्थं` ("to remove that fault"). The fault is the one the verse or the verse before it names, not the antardaśā in general. The report therefore shows a remedy only when the chart meets the stated condition. In the [re-check] rows the condition is not yet read, so they stay out of the product until stage 2.

**J3. The e-text governs, and translations are cross-checks.** Plan §2 sets this rule. Where a published English adds or changes an item, the Sanskrit wins. One example is 56.49-50. A Santhanam-style English gives a tawny cow, but the e-text has `श्वेतां गां`, a white cow. The difference goes in `crossChecks` as `agrees: "partly"`.

**J4. Japa counts follow the word-numerals in planetary order.** Verse 84.20 states the order (`क्रमादर्कादि`) and the multiplier (`सहस्रघ्नाः`). Rudra is read as 11 and tripakṣa right to left as 23, following standard bhūta-saṅkhyā usage. The mantra openings of 84.17-18 are assigned in the same order, because the verse lists nine and the eclipse chapter uses three of them for the Sun, Moon and Rahu in that order (91.9-10). That use corroborates the assignment.

**J5. `श्वेतां गां महिषीं दद्यात्` lists both animals.** The verse has no `वा`. Plain juxtaposition in a list reads as "and". The report says "a white cow and a she-buffalo" and notes that some translations read "or".

**J6. The materials of BPHS 84.4 are for images, not for wearing.** BPHS says the grahas "are to be made" (`कार्याः`) of these materials, and 84.5 offers drawing them on cloth instead. The same list appears in Dutt's Garuḍa ch. CI as things to wear. I follow the BPHS verb and treat Dutt's "wearing" as a different rendering, not as a second source for worn remedies. That stays unconfirmed until the Garuḍa Sanskrit is seen.

**J7. The project's health and death rules govern the wording, not the selection.** Plan §2 forbids death timing. Most antardaśā remedies answer a warning of "untimely death" in a dated period. The remedy, its condition and its reference are shown in full. The warning is described as "the text treats this period as a risk to health" and is never given as a prediction of death. The reader can open the Why? panel to see the verse reference and our translation.

**J8. Harmful or unlawful instructions are reported, not presented as remedies.** These are abandoning a child (93.2), giving away a woman (96.5) and kanyā-dāna (83.31-32, 83.93-94, 83.110). Readers are adults and the text is not hidden. The research note and the Why? panel state plainly that the text says this. The report never lists them as something to do.

**J9. Gifts of animals are described as the text gives them.** The text names cows, she-buffaloes, goats, bulls and a horse. The report states the item and does not substitute a cash value. Only 94.9 allows money "if no cow is available", and the report shows that option only there.

**J10. Chapter 84 is shown as general background, not as a chart-triggered remedy.** Its only trigger, a graha "badly placed" (84.26), is undefined. Defining it would be our interpretation, not the text's. The report shows the chapter 84 table once, as what BPHS gives for each graha, and links to it from any graha that a period remedy names.

## 7. Staged plan

### 7.1 Stage 2: verse check (before any content)

1. Read B1 directly. This needs the owner to allow GitHub for this task or to supply a local copy of `parashara_hora_shastra.md`. Record the line numbers for every passage in §2-§4.
2. Re-read in the raw text every chapter that the summariser swept: 52-60, 83, 84 and 86-96, plus 67-69.
3. Resolve every [re-check] condition in §3.3, and the uncertain readings at 52.22 (`सुब्रह्मजपदानं`), 56.64 ("2nd and 6th") and 83.69.
4. Write our own translations, CC BY-SA, for each remedy verse.
5. Cross-check against Santhanam through a library loan. Record agrees or disagrees per verse, facts only, and record his verse numbers for chapters 47, 52-60 and 83-96.
6. Look for G.C. Sharma's numbering in a library copy.

### 7.2 Rule records and the facts they need

Each antardaśā remedy becomes one provenance record. The current schema cannot hold it as is (§8). The proposed record shape is:

- `rule`: `remedy.upaya.<md>-<ad>-<slug>@1`, for example `remedy.upaya.saturn-moon-2-7-lord@1`.
- `trigger`: `{ kind: "antardasha", md, ad, condition }`, where `condition` is a closed list:
  - `lordOf2or7` (J1)
  - `nodeIn2or7`
  - `inDusthanaOrDebilitatedOr2` (53.35)
  - `joinedWith8or12Lord`
  - `8thLordWith2or7Lords`
  - `none`
- `prescription`: `{ japa?: [deity or text], dana?: [items], homa?: {substance}, puja?: [deity], snana?: {place, timing}, shanti?: {pleases?: graha} }`.
- `sources[]`, `interpretation`, `noteEn`, `crossChecks`, `tests` and `review` as in the current schema.

The facts each remedy needs:

| Fact                                                                               | Exists today?                         |
| ---------------------------------------------------------------------------------- | ------------------------------------- |
| Vimśottarī MD/AD with exact dates                                                  | yes (M2)                              |
| House lordship of each graha from the lagna                                        | yes                                   |
| Graha in the 2nd/7th, the 6th/8th/12th, or debilitated                             | yes                                   |
| Conjunction with the 8th or 12th lord                                              | yes (sign conjunction)                |
| Kālacakra daśā (49.36)                                                             | no; out of scope                      |
| Samudāya aṣṭakavarga (72.11-28)                                                    | M5                                    |
| Birth tithi, karaṇa, yoga and nakṣatra                                             | basic panchang, M2                    |
| Saṅkrānti or eclipse at birth, gaṇḍānta of tithi, nakṣatra and lagna, abhukta mūla | partly; full panchang is M7           |
| Same nakṣatra as a father or brother (89)                                          | needs relatives' charts; out of scope |

Order of work: chapters 52-60 first, because they are fully triggered by facts that exist today. Chapter 47 comes next. Chapters 86-96 follow M7. Chapter 72 follows M5. Chapter 83 comes with the children domain, and the chapter 84 table can ship with the first remedy release.

### 7.3 Where remedies sit in the report

- **A new section, "Remedies in the classical texts".** It follows the dasha section. It lists, for the current and next antardaśā, any remedy whose condition the chart meets. Each entry shows the dates from the dasha section, the condition in plain words, what BPHS prescribes, and the reference.
- **Links from the dasha timeline.** A period row whose condition is met carries a small "BPHS gives a remedy for this period" link to the entry. The link adds no new dates. The dasha section stays the single source of dates.
- **The chapter 84 table.** It appears once, collapsed, as "What BPHS gives for each graha".
- **Wording.** It stays descriptive throughout, for example "For Mercury's sub-period within Ketu's period, BPHS prescribes Viṣṇu-sahasranāma recitation when Mercury rules the 2nd or 7th house (BPHS 59.78-79)." It never says "you must" or "you should".
- **No promise of effect.** The texts say "health follows" (`आरोग्यं … भवेत्`). The report attributes that claim to the text and does not repeat it as our claim.

### 7.4 The "popular tradition" label

Each remedy item, including any that `remedies-popular.md` finds, falls into one of three classes:

1. **Classical.** It has a located verse in a classical text on the schema's list. It is shown in the main remedies section with its reference.
2. **Popular tradition with a source.** It has a definite, citable source outside that list, such as Lal Kitab (a named edition) or a later named text. Gem wearing per graha is the main expected case. It is shown only in the existing "Popular tradition, not in classical texts" section, as a `popular`-family record. The record carries a precise `definition` and names the source and its date. It never enters a decision table.
3. **No source.** It is not shown. This covers retail gem lists and "wear X in dasha Y" claims with no text behind them.

A popular item that contradicts a classical verse is shown with that contrast stated. For example, BPHS gives Ketu's gem as sapphire (3.42), while the common retail list gives cat's-eye.

### 7.5 V3 fixtures

**I found no published worked example** that applies a BPHS antardaśā remedy to a named chart. The fixtures will therefore be semantic fixtures written from the verses, by an agent that has not seen the rule code (plan §11):

- **Aries lagna.** Venus rules the 2nd and the 7th, so a Venus antardaśā triggers the Venus-row remedies. This is the strict reading of J1, and it should pass under either reading.
- **Libra lagna.** Mars rules the 2nd and the 7th. This is the same check for Mars antardaśās.
- **Cancer lagna.** Saturn rules the 7th only, so it should trigger under J1.
- **Rahu in the 7th.** This triggers 56.79-80 in Jupiter-Rahu.
- **A negative case.** No 2nd or 7th connection, so no remedy is shown.

If stage 2 finds a published worked example, for instance in a Santhanam commentary note, it becomes an additional V3 fixture.

### 7.6 Content version

`packages/predict/src/report/content-registry.ts` loads each catalogue file, and `contentVersion` lives only in `content/en/report.json`, currently `0.4.1-r5`. Remedies add a new file set, `content/en/remedies/{rows,rules,report}.json`, with one import and one entry in `CONTENT_FILES`. The new report section is a content change, so `contentVersion` moves to `0.5.0`, a minor bump. Shared links made under 0.4.x then re-render with the remedies section, which the version change makes visible.

### 7.7 Human review

Every remedy record moves through the existing states: draft, then verse-checked, then reviewed. Verse-checked needs a second agent and a Sanskrit check, by a human when one is available. Reviewed needs the Santhanam cross-check and the owner's reading. Until a record is reviewed, the remedies section ships with the visible draft badge (plan §2). The owner should also read the full section once in context, with J7 and J8 in mind, before the first release that includes it.

### 7.8 Licensing

- **Sanskrit verses.** These are public domain. They are typed in from the e-text as `verseSa`, as for every other record. No ELS file is copied, and ELS's English is never used, because the site reserves all rights.
- **Our translations, interpretations and report wording.** These are CC BY-SA 4.0 under `LICENSE-CONTENT.md`, which already covers `packages/predict/content/`, so the new remedies catalogue needs no licence change.
- **Copyrighted translations.** Santhanam and Sharma appear only as locator plus agrees or disagrees.

### 7.9 Report wording and the disclaimer

The existing footer line stays as it is: "Do not base medical, financial or legal decisions on this". The remedies section adds three short sentences at its head:

> These are the remedies that the classical texts prescribe, given as the texts state them. They are religious practices, not treatment. Anyone facing a health, money or legal problem should see a qualified professional.

The about page gets one sentence saying that remedies come from BPHS. It also says that gem recommendations are not in BPHS and appear only under popular tradition with their source named.

### 7.10 Combined stages with doshas

The doshas research is in `docs/research/doshas.md`, and the popular remedies research is in `docs/research/remedies-popular.md`. The three notes share one stage order:

1. **Stage 2, verse check.** This is §7.1, widened to cover the BPHS 83 and 85-96 verses that `doshas.md` cites. No content is built before it.
2. **Stage 3, period remedies.** These are the chapter 52-60 antardaśā remedies and the chapter 47 mahādaśā remedies (§7.2), with the chapter 84 table as background. Every trigger fact exists today.
3. **Stage 4, panchang doshas and their śānti.** This covers amāvasyā, Kṛṣṇa caturdaśī, Viṣṭi karaṇa, the Vyatīpāta, Parigha and Vajra yogas, and lagna and nakṣatra gaṇḍānta (`doshas.md` stage 1). `doshas.md` §2 found these computable from existing facts, so they need not wait for M7, contrary to the order given in §7.2. Tithi gaṇḍānta, saṅkrānti and eclipse births still wait for the new facts in `doshas.md` stage 3.
4. **Stage 5, the BPHS 83 śāpa yogas and their remedies.** This follows `doshas.md` stage 2. It waits for the user's decisions on whether to show śāpa at all, on the STYLE.md wording (`doshas.md` §6) and on the meaning of "weak".
5. **Stage 6, popular-tradition items with a named source.** This covers the items listed in `remedies-popular.md` and any popular dosha that clears the bar.

The two research notes disagree on Kaal Sarp. `remedies-popular.md` found no source. `doshas.md` found B. V. Raman's 1947 discussion, quoted secondhand, and rates it later-traditional but weak. Neither note read Raman directly. Kaal Sarp therefore stays out until someone reads Raman's own text, which is decision 5 in `doshas.md` §7.

## 8. Proposed changes to docs/spec (for the owner to decide)

These changes belong in `docs/spec/`. They have not been made, and the owner decides whether to make them.

1. **`provenance.schema.json` and `provenance.md`.** Add a remedy record type. One option is a new family `upaya` with a domain `remedy`. The domain would be added to the schema's `domain` enum and to `Domain` in `contracts.ts`, so that the rule pattern `remedy.upaya.<slug>@n` validates. Add the `trigger` and `prescription` objects of §7.2, and require `trigger.condition` to come from the closed list. Remedy records never enter decision tables, which is the same rule as for `popular`.
2. **`provenance.schema.json` text enum.** Add "Brihat Samhita" and "Garuda Purana" only if a record ever cites them. Nothing in this note needs them yet.
3. **`sources.md` §1.1.** Add ELS as source B7. Its URL pattern is `enjoylearningsanskrit.com/scriptures/parashara/chapter-N`. It is the same text and numbering as B1, shown by 48.1-2, typos included. Its terms are "All rights reserved to enjoylearningsanskrit.com 2012-2026", and it was accessible on 2026-11-14. Also note that GitHub is blocked by a project hook, which affects B1, J1-J3 and M1.
4. **A new `docs/spec/remedies.md`.** This would hold the closed condition list, J1-J10 as binding interpretations, and the report placement in §7.3.
5. **`decision-tables.md`.** No change. Remedies do not feed domain states.

## 9. What stayed unconfirmed

- Every Santhanam verse number. Chapter numbers are inferred from a secondary chapter list, and verse numbers are weakly supported for chapters 56 and 57 only.
- Every G.C. Sharma locator.
- The conditions marked [re-check] in §3.3, and the readings at 52.22, 56.64 and 83.69.
- Chapter 83 and chapters 95-96 were read only through a sub-agent's summary.
- Chapters 67-69 may be truncated on ELS.
- The Jātaka Pārijāta gem verse: its attribution and locator.
- The Yājñavalkya parallel to BPHS 84, and the Sanskrit of Garuḍa Purāṇa ch. CI.
- Bṛhat Saṃhitā ch. 81-83, and Sārāvalī, Jātaka Pārijāta, Bṛhajjātaka, Muhūrta Cintāmaṇi and Uttara Kālāmṛta on remedies, none of which were searched.
