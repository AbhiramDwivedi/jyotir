"""Generate docs/spec/functional-nature.json from the BPHS 34 readings below.

Run: python3 docs/spec/tools/gen_functional_nature.py docs/spec/functional-nature.json
Every class is either verse-stated (BPHS 34.<n>) or derived from the general
rules 34.2-34.17 (rule ids G1..G9 in functional-nature.md).
"""
import json
import sys

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
         "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]

# Per lagna: graha -> (class, [reasons], source) where source is "verse" or "derived".
# maraka: grahas the lagna verse marks as killer / maraka-lakshana.
D = {
 "Aries": dict(verses="34.19-22", g={
   "Sun": ("benefic", ["5th lord (trikona) [G1]", "named shubha in BPHS 34.20"], "verse"),
   "Moon": ("neutral", ["4th lord only; natural benefic owning a kendra loses beneficence (kendradhipati dosha) [G2]", "not named in the Aries verses 34.19-22"], "derived"),
   "Mars": ("benefic", ["lagna lord (1st is kendra and trikona) [G1]", "also 8th lord, but BPHS 34.19: 'randhreshatve 'pi bhuputro bhavec chubhasahayavan' (even as 8th lord Mars assists the good)"], "verse"),
   "Mercury": ("malefic", ["3rd and 6th lord [G3]", "named papa in BPHS 34.20"], "verse"),
   "Jupiter": ("benefic", ["9th lord (trikona) [G1]; 12th lordship judged by its other sign (9th) [G4]", "named shubha in BPHS 34.20"], "verse"),
   "Venus": ("malefic", ["2nd and 7th lord", "named papa in BPHS 34.20 and the direct killer (maraka) in 34.21"], "verse"),
   "Saturn": ("malefic", ["10th and 11th lord; 11th lordship [G3] prevails", "named papa in BPHS 34.20"], "verse"),
  }, yk=[], combos=[], maraka=["Venus", "Saturn"],
  notes=["BPHS 34.20: the mere combination of Saturn (10th) and Jupiter (9th) does not give good results (cf. 34.15: kendra/trikona lords that also own bad houses give no yoga)."],
  disputed=[
   {"graha": "Moon", "issue": "not named in 34.19-22", "choice": "neutral", "why": "G2: natural benefic owning only a kendra; 34.10 makes the Moon's kendradhipati dosha the weakest, so neutral rather than malefic"},
   {"graha": "Mars", "issue": "8th lordship (G5) vs lagna lordship (G1)", "choice": "benefic", "why": "34.19 states it explicitly; the reading 'shubhasahayavan' is slightly uncertain (see Sanskrit notes)"},
  ]),
 "Taurus": dict(verses="34.23-24", g={
   "Sun": ("benefic", ["4th lord; natural malefic owning a kendra loses maleficence [G2]", "named shubha in BPHS 34.23"], "verse"),
   "Moon": ("malefic", ["3rd lord [G3]", "named papa in BPHS 34.23"], "verse"),
   "Mars": ("neutral", ["7th lord (natural malefic owning kendra [G2]) and 12th lord (by association [G4])", "listed among maraka-lakshana grahas in 34.24 (maraka flag, not a class)"], "derived"),
   "Mercury": ("benefic", ["2nd and 5th lord; 5th (trikona) [G1]", "BPHS 34.23: 'budhas tv alpashubhapradah' (gives a little good): mild"], "verse"),
   "Jupiter": ("malefic", ["8th and 11th lord [G3][G5]", "named papa in BPHS 34.23; maraka-lakshana in 34.24"], "verse"),
   "Venus": ("malefic", ["lagna lord but also 6th lord", "named papa in BPHS 34.23"], "verse"),
   "Saturn": ("benefic", ["9th (trikona) and 10th (kendra) lord [G6]", "named shubha and rajayogakara in BPHS 34.23"], "verse"),
  }, yk=["Saturn"], combos=[], maraka=["Jupiter", "Mars"],
  notes=["34.24 reads 'jivadayo kujash capi santi maraka-lakshanah': Jupiter 'and the others' (scope of 'adayah' unclear) and Mars are maraka."],
  disputed=[
   {"graha": "Venus", "issue": "lagna lord (G1) called papa by the verse", "choice": "malefic", "why": "the verse is explicit; 6th lordship [G3] is taken to prevail per 34.7a ('the stronger combination overrides the weaker'). Many modern authors call Venus neutral/benefic for Taurus; owner review needed"},
   {"graha": "Mars", "issue": "class not stated, only maraka", "choice": "neutral", "why": "G2 + G4; maraka is recorded as a separate flag"},
  ]),
 "Gemini": dict(verses="34.25-26", g={
   "Sun": ("malefic", ["3rd lord [G3]", "named papa in BPHS 34.25"], "verse"),
   "Moon": ("neutral", ["2nd lord: results by association [G4]", "BPHS 34.26: chief killer (maraka) and 'sahacaryac ca pakadah' (gives results by association)"], "verse"),
   "Mars": ("malefic", ["6th and 11th lord [G3]", "named papa in BPHS 34.25"], "verse"),
   "Mercury": ("benefic", ["lagna lord [G1]; 4th lordship would bring kendradhipati dosha [G2]", "not named in 34.25-26"], "derived"),
   "Jupiter": ("malefic", ["7th and 10th lord: double kendra lordship of the strongest natural benefic (34.10) [G2]", "named papa in BPHS 34.25"], "verse"),
   "Venus": ("benefic", ["5th lord (trikona) [G1]; 12th judged by the other sign [G4]", "BPHS 34.25: 'eka eva kavih shubhah' (Venus alone is benefic)"], "verse"),
   "Saturn": ("mixed", ["9th lord (trikona) [G1] and 8th lord [G5]", "34.6b: an 8th lord that also owns a trikona gives good results", "34.25: Saturn-Jupiter combination is 'as for Aries' (i.e. no yoga)"], "derived"),
  }, yk=[], combos=[], maraka=["Moon"],
  notes=["34.25 'shanaishcarena jivasya yogo meshabhavo yatha': Saturn+Jupiter combination as for Aries (no yoga)."],
  disputed=[
   {"graha": "Mercury", "issue": "not named; lagna lord vs 4th-lord kendradhipati dosha", "choice": "benefic", "why": "lagna is both kendra and trikona (34.3) so trikona beneficence prevails"},
   {"graha": "Saturn", "issue": "not classified; 8th + 9th lord", "choice": "mixed", "why": "34.6b favours good results for a trikona-owning 8th lord, but 34.25 denies yoga with Jupiter; reported as mixed rather than guessed"},
  ]),
 "Cancer": dict(verses="34.27-28", g={
   "Sun": ("neutral", ["2nd lord: results by association [G4]", "BPHS 34.28: 'arkas tu sahacaryat phalapradah'"], "verse"),
   "Moon": ("benefic", ["lagna lord [G1]", "named shubha in BPHS 34.27"], "verse"),
   "Mars": ("benefic", ["5th (trikona) and 10th (kendra) lord [G6]", "BPHS 34.27: 'purnayogakarah sakshan mangalo' (Mars is a full yogakaraka)"], "verse"),
   "Mercury": ("malefic", ["3rd and 12th lord [G3]", "named papa in BPHS 34.27"], "verse"),
   "Jupiter": ("benefic", ["9th lord (trikona) [G1]; 6th lord [G3]", "named shubha in BPHS 34.27"], "verse"),
   "Venus": ("malefic", ["4th and 11th lord [G2][G3]", "named papa in BPHS 34.27"], "verse"),
   "Saturn": ("malefic", ["7th and 8th lord [G5]", "BPHS 34.28: 'nihanta 'rkasutah' (Saturn is the killer)"], "verse"),
  }, yk=["Mars"], combos=[], maraka=["Saturn"], notes=[],
  disputed=[
   {"graha": "Saturn", "issue": "verse says killer, not papa", "choice": "malefic", "why": "8th lordship [G5] with no trikona and no Sun/Moon exemption"},
  ]),
 "Leo": dict(verses="34.29-30", g={
   "Sun": ("benefic", ["lagna lord [G1]", "named shubha in BPHS 34.29"], "verse"),
   "Moon": ("neutral", ["12th lord: results by association [G4]", "BPHS 34.30: maraka, 'sahacaryat phalapradah'"], "verse"),
   "Mars": ("benefic", ["4th (kendra) and 9th (trikona) lord [G6]", "named shubha in BPHS 34.29"], "verse"),
   "Mercury": ("malefic", ["2nd and 11th lord [G3]", "named papa in BPHS 34.29"], "verse"),
   "Jupiter": ("benefic", ["5th lord (trikona) and 8th lord: 34.6b trikona lordship gives good results [G5]", "named shubha in BPHS 34.29"], "verse"),
   "Venus": ("malefic", ["3rd and 10th lord [G3]", "named papa in BPHS 34.29"], "verse"),
   "Saturn": ("malefic", ["6th and 7th lord [G3]", "named papa and maraka in BPHS 34.29-30"], "verse"),
  }, yk=["Mars"], combos=[], maraka=["Saturn", "Moon"],
  notes=["34.29: the mere combination of Jupiter and Venus does not give good results."],
  disputed=[
   {"graha": "Mars", "issue": "verse says shubha but does not use the word yogakaraka for Leo", "choice": "yogakaraka", "why": "general rule 34.13 (one planet owning kendra and trikona) applies; label is derived, not verse-stated"},
  ]),
 "Virgo": dict(verses="34.31-32", g={
   "Sun": ("neutral", ["12th lord: results by association [G4]", "BPHS 34.32: 'suryah sahacaryaphalapradah'"], "verse"),
   "Moon": ("malefic", ["11th lord [G3]", "named papa in BPHS 34.31"], "verse"),
   "Mars": ("malefic", ["3rd and 8th lord [G3][G5]", "named papa in BPHS 34.31"], "verse"),
   "Mercury": ("benefic", ["lagna and 10th lord [G1]", "named shubha in BPHS 34.31"], "verse"),
   "Jupiter": ("malefic", ["4th and 7th lord: double kendradhipati dosha [G2]", "named papa in BPHS 34.31"], "verse"),
   "Venus": ("benefic", ["2nd and 9th lord; 9th (trikona) [G1]", "named shubha in BPHS 34.31; also maraka per 34.32"], "verse"),
   "Saturn": ("mixed", ["5th lord (trikona) [G1] and 6th lord [G3]", "not named in 34.31-32"], "derived"),
  }, yk=[], combos=[["Venus", "Mercury"]], maraka=["Venus"], notes=[],
  disputed=[
   {"graha": "Saturn", "issue": "not named; trikona + 6th", "choice": "mixed", "why": "two opposing lordships of the same rank; no verse resolves it"},
   {"graha": "Venus+Mercury", "issue": "34.31 'bhargavendusutav eva bhavetam yogakarakau' (dual)", "choice": "recorded as a yogakaraka combination, not two single yogakarakas", "why": "dual form; neither owns a kendra and a trikona other than the lagna"},
  ]),
 "Libra": dict(verses="34.33-34", g={
   "Sun": ("malefic", ["11th lord [G3]", "named papa in BPHS 34.33"], "verse"),
   "Moon": ("neutral", ["10th lord; natural benefic owning a kendra [G2]", "part of the rajayoga pair in 34.33"], "derived"),
   "Mars": ("malefic", ["2nd and 7th lord", "named papa in BPHS 34.33; 'kujo nihanti' (killer) in 34.34"], "verse"),
   "Mercury": ("benefic", ["9th lord (trikona) [G1]; 12th by the other sign [G4]", "named shubha in BPHS 34.33"], "verse"),
   "Jupiter": ("malefic", ["3rd and 6th lord [G3]", "named papa in BPHS 34.33"], "verse"),
   "Venus": ("neutral", ["lagna lord [G1] and 8th lord [G5]", "BPHS 34.34: 'shukrah samah' (Venus is neutral)"], "verse"),
   "Saturn": ("benefic", ["4th (kendra) and 5th (trikona) lord [G6]", "named shubha in BPHS 34.33"], "verse"),
  }, yk=["Saturn"], combos=[["Moon", "Mercury"]], maraka=["Mars", "Jupiter"],
  notes=["34.33: 'bhavetam rajayogasya karakau candratatsutau' (Moon and Mercury cause rajayoga)."],
  disputed=[
   {"graha": "Saturn", "issue": "verse says shubha only", "choice": "yogakaraka", "why": "34.13 (kendra + trikona owner); label derived"},
   {"graha": "Venus", "issue": "lagna lord called neutral", "choice": "neutral", "why": "verse-stated; 8th lordship [G5] offsets lagna lordship"},
  ]),
 "Scorpio": dict(verses="34.35-36", g={
   "Sun": ("neutral", ["10th lord; natural malefic owning a kendra [G2]", "part of the yogakaraka pair in 34.35"], "derived"),
   "Moon": ("benefic", ["9th lord (trikona) [G1]", "named shubha in BPHS 34.35"], "verse"),
   "Mars": ("neutral", ["lagna lord [G1] and 6th lord [G3]", "BPHS 34.36: 'kujah samah' (Mars neutral)"], "verse"),
   "Mercury": ("malefic", ["8th and 11th lord [G3][G5]", "named papa in BPHS 34.35"], "verse"),
   "Jupiter": ("benefic", ["2nd and 5th lord; 5th (trikona) [G1]", "named shubha in BPHS 34.35"], "verse"),
   "Venus": ("malefic", ["7th and 12th lord", "named papa and maraka in BPHS 34.35-36"], "verse"),
   "Saturn": ("malefic", ["3rd and 4th lord; 3rd lordship [G3]", "named papa in BPHS 34.35"], "verse"),
  }, yk=[], combos=[["Sun", "Moon"]], maraka=["Venus"], notes=[],
  disputed=[
   {"graha": "Mars", "issue": "lagna lord called neutral", "choice": "neutral", "why": "verse-stated (6th lordship offsets)"},
  ]),
 "Sagittarius": dict(verses="34.37-38", g={
   "Sun": ("benefic", ["9th lord (trikona) [G1]", "named shubha in BPHS 34.37"], "verse"),
   "Moon": ("neutral", ["8th lord, but the 8th-lord fault does not apply to Sun and Moon (34.7b) [G5]", "not named in 34.37-38"], "derived"),
   "Mars": ("benefic", ["5th lord (trikona) [G1]; 12th by the other sign [G4]", "named shubha in BPHS 34.37"], "verse"),
   "Mercury": ("neutral", ["7th and 10th lord: double kendradhipati dosha [G2]", "part of the yoga pair in 34.37"], "derived"),
   "Jupiter": ("neutral", ["lagna and 4th lord", "BPHS 34.38: 'guruh samaphalah' (Jupiter gives neutral results)"], "verse"),
   "Venus": ("malefic", ["6th and 11th lord [G3]", "BPHS 34.37: 'eka eva kavih papah'; maraka in 34.38"], "verse"),
   "Saturn": ("malefic", ["2nd and 3rd lord [G3]", "BPHS 34.37: killer (nihanta)"], "verse"),
  }, yk=[], combos=[["Sun", "Mercury"]], maraka=["Saturn", "Venus"], notes=[],
  disputed=[
   {"graha": "Mercury", "issue": "not classified alone", "choice": "neutral", "why": "G2; Mercury's kendradhipati dosha is mid-strength (34.10); yoga only with the Sun"},
   {"graha": "Jupiter", "issue": "lagna lord called neutral", "choice": "neutral", "why": "verse-stated (kendradhipati dosha of the 4th)"},
  ]),
 "Capricorn": dict(verses="34.39-40", g={
   "Sun": ("neutral", ["8th lord; Sun/Moon exemption (34.7b) [G5]", "BPHS 34.40: 'suryah samaphalah'"], "verse"),
   "Moon": ("malefic", ["7th lord", "named papa in BPHS 34.39"], "verse"),
   "Mars": ("malefic", ["4th and 11th lord [G3]", "named papa and killer in BPHS 34.39"], "verse"),
   "Mercury": ("benefic", ["6th and 9th lord; 9th (trikona) [G1]", "named shubha in BPHS 34.39"], "verse"),
   "Jupiter": ("malefic", ["3rd and 12th lord [G3]", "named papa in BPHS 34.39"], "verse"),
   "Venus": ("benefic", ["5th (trikona) and 10th (kendra) lord [G6]", "BPHS 34.40: 'kavir ekah suyogakrt' (Venus alone makes good yoga)"], "verse"),
   "Saturn": ("benefic", ["lagna and 2nd lord [G1]", "BPHS 34.39: 'mandah svayam na hanta' (Saturn does not kill by himself)"], "derived"),
  }, yk=["Venus"], combos=[], maraka=["Mars", "Jupiter", "Moon"],
  notes=["34.39: 'hanti papah kujadayah' - the malefics Mars etc. kill."],
  disputed=[
   {"graha": "Moon", "issue": "natural benefic kendra lord called papa", "choice": "malefic", "why": "verse-stated; G2 alone would give neutral"},
   {"graha": "Saturn", "issue": "only 'does not kill by himself'", "choice": "benefic", "why": "lagna lord [G1]; 2nd lordship by association"},
  ]),
 "Aquarius": dict(verses="34.41-42", g={
   "Sun": ("neutral", ["7th lord; natural malefic owning a kendra [G2]", "BPHS 34.42: killer (hanta)"], "derived"),
   "Moon": ("malefic", ["6th lord [G3]", "named papa in BPHS 34.41"], "verse"),
   "Mars": ("malefic", ["3rd and 10th lord [G3]", "named papa in BPHS 34.41; killer in 34.42"], "verse"),
   "Mercury": ("mixed", ["5th (trikona) and 8th lord", "BPHS 34.42: 'budho madhyaphalah' (Mercury gives middling results)"], "verse"),
   "Jupiter": ("malefic", ["2nd and 11th lord [G3]", "named papa in BPHS 34.41"], "verse"),
   "Venus": ("benefic", ["4th (kendra) and 9th (trikona) lord [G6]", "named shubha in BPHS 34.41; rajayogakara (reading uncertain, see notes)"], "verse"),
   "Saturn": ("benefic", ["lagna lord [G1]; 12th by the other sign [G4]", "named shubha in BPHS 34.41"], "verse"),
  }, yk=["Venus"], combos=[], maraka=["Sun", "Mars"],
  notes=["34.41 e-text reads 'rajayogakaro jnejah kavir eva brhaspatih': 'jnejah' is taken as a corruption of 'jneyah'; whether 'brhaspatih' closes 34.41 or opens the killer list of 34.42 is UNCERTAIN."],
  disputed=[
   {"graha": "Mercury", "issue": "trikona lord also 8th lord", "choice": "mixed", "why": "verse 'madhyaphala'; contrast 34.6b which would make it good"},
   {"graha": "Jupiter", "issue": "possibly also a killer depending on reading of 34.41/42", "choice": "malefic, maraka not set", "why": "uncertain reading; only certain markings encoded"},
  ]),
 "Pisces": dict(verses="34.43-44", g={
   "Sun": ("malefic", ["6th lord [G3]", "named papa (amshumat) in BPHS 34.43"], "verse"),
   "Moon": ("benefic", ["5th lord (trikona) [G1]", "named shubha in BPHS 34.43"], "verse"),
   "Mars": ("benefic", ["2nd lord and 9th lord (trikona) [G1]", "named shubha in BPHS 34.43; 34.44: maraka but does not kill"], "verse"),
   "Mercury": ("malefic", ["4th and 7th lord: double kendradhipati dosha [G2]", "named papa and maraka in BPHS 34.43-44"], "verse"),
   "Jupiter": ("benefic", ["lagna and 10th lord [G1]", "part of the yogakaraka pair in 34.43"], "derived"),
   "Venus": ("malefic", ["3rd and 8th lord [G3][G5]", "named papa in BPHS 34.43"], "verse"),
   "Saturn": ("malefic", ["11th and 12th lord [G3]", "named papa and maraka in BPHS 34.43-44"], "verse"),
  }, yk=[], combos=[["Mars", "Jupiter"]], maraka=["Saturn", "Mercury"],
  notes=["34.43 ends with an apparently redundant 'ca mahisutah' (reading uncertain)."],
  disputed=[
   {"graha": "Jupiter", "issue": "not classified alone", "choice": "benefic", "why": "lagna lord [G1]; kendradhipati dosha of the 10th outweighed"},
  ]),
}

NODES = {
    "class": "neutral",
    "conditional": True,
    "reasons": [
        "No fixed functional nature. BPHS 34.16: Rahu and Ketu give the results of the house lord they are joined with and of the house they occupy.",
        "BPHS 34.17: if in a kendra or trikona and joined with or aspected by the lord of the other kind of house, they become yogakarakas. Evaluated per chart by the engine, never static.",
    ],
    "source": "derived",
}


def build():
    out = {}
    for i, lagna in enumerate(SIGNS):
        d = D[lagna]
        lords = [LORDS[(i + h) % 12] for h in range(12)]
        grahas = {}
        for g in GRAHAS:
            cls, reasons, src = d["g"][g]
            houses = [h + 1 for h in range(12) if lords[h] == g]
            grahas[g] = {
                "class": cls,
                "houses": houses,
                "reasons": reasons,
                "source": src,
                "maraka": g in d["maraka"],
            }
        grahas["Rahu"] = dict(NODES, houses=[], maraka=False)
        grahas["Ketu"] = dict(NODES, houses=[], maraka=False)
        out[lagna] = {
            "houseLords": lords,
            "grahas": grahas,
            "yogakaraka": d["yk"],
            "yogakarakaCombinations": d["combos"],
            "notes": d["notes"],
            "disputed": d["disputed"],
            "verses": "BPHS 34.2-17 (general) and " + d["verses"],
        }
    # Top-level keys are lagnas only (schema in functional-nature.md); version and
    # source metadata live in the Markdown spec.
    return out


if __name__ == "__main__":
    data = build()
    # sanity: houseLords consistent with houses
    for lg, v in data.items():
        for g, e in v["grahas"].items():
            for h in e["houses"]:
                assert v["houseLords"][h - 1] == g, (lg, g, h)
        for g in v["yogakaraka"]:
            hs = set(v["grahas"][g]["houses"])
            assert hs & {4, 7, 10} and hs & {5, 9}, (lg, g)
    with open(sys.argv[1], "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
