"""Ashtakoota Guna Milan (36 points), standard North Indian tables, from Moon positions."""

from __future__ import annotations

from .chart import NAKSHATRAS, SIGNS, SIGN_LORDS, relationship

# 1. Varna by Moon sign: water=Brahmin, fire=Kshatriya, earth=Vaishya, air=Shudra.
VARNA_NAMES = ["Shudra", "Vaishya", "Kshatriya", "Brahmin"]   # rank 0..3


def varna(sign: int) -> int:
    return {0: 2, 1: 1, 2: 0, 3: 3}[sign % 4]   # fire, earth, air, water by sign % 4


# 2. Vashya groups. Sagittarius: 1st half Manava, 2nd half Chatushpada.
#    Capricorn: 1st half Chatushpada, 2nd half Jalachara.
VASHYA_GROUPS = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"]


def vashya(sign: int, deg_in_sign: float) -> int:
    if sign == 8:
        return 1 if deg_in_sign < 15 else 0
    if sign == 9:
        return 0 if deg_in_sign < 15 else 2
    return {0: 0, 1: 0, 2: 1, 3: 2, 4: 3, 5: 1, 6: 1, 7: 4, 10: 1, 11: 2}[sign]


# Rows = groom, columns = bride, order as VASHYA_GROUPS.
VASHYA_TABLE = [
    [2, 1, 1, 0.5, 1],
    [1, 2, 0.5, 0, 1],
    [1, 0.5, 2, 1, 1],
    [0.5, 0, 1, 2, 0],
    [1, 1, 1, 0, 2],
]

# 4. Yoni animal by nakshatra.
YONI_ANIMALS = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow",
                "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"]
_Y = {n: i for i, n in enumerate(YONI_ANIMALS)}
NAK_YONI = [_Y[a] for a in [
    "Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat",
    "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer", "Dog",
    "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant"]]
YONI_TABLE = [
    #Hor Ele She Ser Dog Cat Rat Cow Buf Tig Dee Mon Mgo Lio
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],   # Horse
    [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],   # Elephant
    [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],   # Sheep
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],   # Serpent
    [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],   # Dog
    [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],   # Cat
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],   # Rat
    [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],   # Cow
    [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],   # Buffalo
    [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],   # Tiger
    [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],   # Deer
    [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],   # Monkey
    [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],   # Mongoose
    [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],   # Lion
]

# 6. Gana by nakshatra: 0 Deva, 1 Manushya, 2 Rakshasa.
GANA_NAMES = ["Deva", "Manushya", "Rakshasa"]
NAK_GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]
GANA_TABLE = [   # rows groom, cols bride
    [6, 6, 1],
    [5, 6, 0],
    [1, 0, 6],
]

# 8. Nadi: zig-zag Adi, Madhya, Antya, Antya, Madhya, Adi, ...
NADI_NAMES = ["Adi", "Madhya", "Antya"]


def nadi(nak: int) -> int:
    return [0, 1, 2, 2, 1, 0][nak % 6]


TARA_NAMES = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha",
              "Mitra", "Ati-Mitra"]


def _tara(from_nak: int, to_nak: int) -> int:
    """Tara number 1..9 of `to_nak` counted from `from_nak` (inclusive)."""
    return ((to_nak - from_nak) % 27) % 9 + 1


def _maitri(a: str, b: str) -> float:
    if a == b:
        return 5
    ra, rb = relationship(a, b), relationship(b, a)
    pair = sorted([ra, rb])
    return {
        ("friend", "friend"): 5, ("friend", "neutral"): 4, ("neutral", "neutral"): 3,
        ("enemy", "friend"): 1, ("enemy", "neutral"): 0.5, ("enemy", "enemy"): 0,
    }[tuple(pair)]


def moon_of(chart_data: dict) -> dict:
    m = next(p for p in chart_data["chart"]["planets"] if p["name"] == "Moon")
    return {"nak": m["nakshatra_index"], "sign": m["sign_index"], "deg": m["degree"]}


def guna_milan(groom: dict, bride: dict) -> dict:
    """groom/bride: {"nak": 0-26, "sign": 0-11, "deg": degree in sign}."""
    g, b = groom, bride
    k = []

    gv, bv = varna(g["sign"]), varna(b["sign"])
    k.append(("Varna", 1, 1 if gv >= bv else 0,
              f"groom {VARNA_NAMES[gv]}, bride {VARNA_NAMES[bv]}"
              + ("" if gv >= bv else " (bride's varna higher)")))

    gw, bw = vashya(g["sign"], g["deg"]), vashya(b["sign"], b["deg"])
    k.append(("Vashya", 2, VASHYA_TABLE[gw][bw],
              f"groom {VASHYA_GROUPS[gw]}, bride {VASHYA_GROUPS[bw]}"))

    t1, t2 = _tara(b["nak"], g["nak"]), _tara(g["nak"], b["nak"])
    good = [t not in (3, 5, 7) for t in (t1, t2)]
    tara_score = 1.5 * sum(good)
    k.append(("Tara", 3, tara_score,
              f"bride->groom {t1} ({TARA_NAMES[t1 - 1]}), groom->bride {t2} "
              f"({TARA_NAMES[t2 - 1]}); 3/5/7 inauspicious"))

    gy, by_ = NAK_YONI[g["nak"]], NAK_YONI[b["nak"]]
    k.append(("Yoni", 4, YONI_TABLE[gy][by_],
              f"groom {YONI_ANIMALS[gy]}, bride {YONI_ANIMALS[by_]}"))

    gl, bl = SIGN_LORDS[g["sign"]], SIGN_LORDS[b["sign"]]
    k.append(("Graha Maitri", 5, _maitri(gl, bl),
              f"lords {gl} / {bl}: " + ("same lord" if gl == bl else
                                         f"{gl}->{bl} {relationship(gl, bl)}, "
                                         f"{bl}->{gl} {relationship(bl, gl)}")))

    gg, bg = NAK_GANA[g["nak"]], NAK_GANA[b["nak"]]
    k.append(("Gana", 6, GANA_TABLE[gg][bg], f"groom {GANA_NAMES[gg]}, bride {GANA_NAMES[bg]}"))

    dist = (b["sign"] - g["sign"]) % 12 + 1          # bride's sign counted from groom's
    back = (g["sign"] - b["sign"]) % 12 + 1
    bhakoot_bad = dist in (2, 12, 5, 9, 6, 8)
    k.append(("Bhakoot", 7, 0 if bhakoot_bad else 7,
              f"signs {SIGNS[g['sign']]} / {SIGNS[b['sign']]}: {dist}/{back}"
              + (" -> Bhakoot dosha" if bhakoot_bad else "")))

    gn, bn = nadi(g["nak"]), nadi(b["nak"])
    k.append(("Nadi", 8, 0 if gn == bn else 8,
              f"groom {NADI_NAMES[gn]}, bride {NADI_NAMES[bn]}"
              + (" -> Nadi dosha" if gn == bn else "")))

    kootas = [{"koota": n, "max": mx, "score": sc, "reason": r} for n, mx, sc, r in k]
    total = sum(x["score"] for x in kootas)
    return {
        "groom": {"nakshatra": NAKSHATRAS[g["nak"]], "sign": SIGNS[g["sign"]]},
        "bride": {"nakshatra": NAKSHATRAS[b["nak"]], "sign": SIGNS[b["sign"]]},
        "kootas": kootas, "total": total, "max": 36,
        "nadi_dosha": gn == bn, "bhakoot_dosha": bhakoot_bad,
    }


def render_match(groom_name: str, bride_name: str, res: dict) -> str:
    L = [f"# Guna Milan: {groom_name} (groom) x {bride_name} (bride)", ""]
    L.append(f"- Groom Moon: {res['groom']['sign']}, {res['groom']['nakshatra']}")
    L.append(f"- Bride Moon: {res['bride']['sign']}, {res['bride']['nakshatra']}")
    L.append("")
    L.append("| Koota | Score | Max | Reason |")
    L.append("|---|---|---|---|")
    for x in res["kootas"]:
        L.append(f"| {x['koota']} | {x['score']:g} | {x['max']} | {x['reason']} |")
    L.append(f"| **Total** | **{res['total']:g}** | **36** | |")
    L.append("")
    flags = []
    if res["nadi_dosha"]:
        flags.append("**Nadi dosha** (same Nadi)")
    if res["bhakoot_dosha"]:
        flags.append("**Bhakoot dosha** (2/12, 5/9 or 6/8 sign relation)")
    L.append("Doshas: " + (", ".join(flags) if flags else "none flagged") + ".")
    L.append("")
    L.append("_Scored with standard North Indian Ashtakoota tables; commonly cited exceptions "
             "(cancellations) exist and are not applied here._")
    L.append("")
    return "\n".join(L)
