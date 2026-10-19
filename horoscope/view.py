"""Presentation layer shared by the Markdown and PDF exporters.

Works only on the saved chart dict (see cli.build_chart) and the guna_milan result
dict. Must not import chart.py / place.py / swisseph: the dicts are the contract.
"""

from __future__ import annotations

from collections.abc import Callable

from .signs import PLANET_ABBR, SIGNS


# (division, Markdown/PDF heading, title inside the chart)
DIVISIONS = [("D1", "Rasi chart (D1)", "D1 Rasi"), ("D9", "Navamsa chart (D9)", "D9 Navamsa")]

PLANET_HEADERS = ["Planet", "Sign", "Degree", "Nakshatra (pada)", "Nak. lord", "House", "R",
                  "Combust", "Dignity", "D9"]

MANGAL_FOOTNOTE = ("Notes only: Mars in houses 1, 4, 7, 8, 12 (North Indian set) counted "
                   "separately from lagna, Moon and Venus; no cancellation rules applied.")
MATCH_CAVEAT = ("Scored with standard North Indian Ashtakoota tables; commonly cited exceptions "
                "(cancellations) exist and are not applied here.")


def _plain(s: str) -> str:
    return s


# ---------------------------------------------------------------- divisional charts

def planet_label(p: dict, retro: bool = True) -> str:
    """Short label, e.g. "Sa(R)". Rahu/Ketu are always retrograde, so never marked."""
    lab = PLANET_ABBR[p["name"]]
    if retro and p["retrograde"] and p["name"] not in ("Rahu", "Ketu"):
        lab += "(R)"
    return lab


def lagna_sign(chart: dict, division: str = "D1") -> int:
    """Sign index (0 = Aries) of the lagna in D1 or D9."""
    lagna = chart["lagna"]
    return lagna["sign_index"] if division == "D1" else SIGNS.index(lagna["navamsa"])


def placements(chart: dict, division: str = "D1") -> dict[int, list[str]]:
    """Sign index -> planet labels. D1 labels carry (R); D9 labels do not."""
    out: dict[int, list[str]] = {}
    for p in chart["planets"]:
        if division == "D1":
            out.setdefault(p["sign_index"], []).append(planet_label(p))
        else:
            out.setdefault(SIGNS.index(p["navamsa"]), []).append(planet_label(p, retro=False))
    return out


# ---------------------------------------------------------------- birth details

def birth_details(data: dict) -> list[tuple[str, str]]:
    inp, place, tz, c = data["input"], data["place"], data["timezone"], data["chart"]
    lagna = c["lagna"]
    return [
        ("Born", f"{inp['date']} {inp['time']} local ({tz['label']}, {tz['offset']})"),
        ("UTC", f"{c['utc']}  (JD UT {c['jd_ut']:.6f})"),
        ("Place", f"{place['display']}  (lat {place['lat']:.4f}, lon {place['lon']:.4f};"
                  f" source: {place['source']})"),
        ("Time zone", f"{tz['zone']} via {tz['source']}, offset used {tz['offset']}"),
        ("Ayanamsa", f"Lahiri {c['ayanamsa_dms']} ({c['ayanamsa']:.4f} deg);"
                     f" whole-sign houses; {c['node_type']} node"),
        ("Lagna", f"{lagna['sign']} {lagna['degree_dms']}, {lagna['nakshatra']}"
                  f" pada {lagna['pada']} (lord {lagna['nakshatra_lord']}); navamsa "
                  f"{lagna['navamsa']}"),
    ]


def conventions(chart: dict) -> str:
    return (f"Sidereal, Lahiri ayanamsa; whole-sign houses; {chart['node_type']} node; "
            f"Vimshottari (365.25-day years); North Indian calculation conventions")


# ---------------------------------------------------------------- tables

def planet_rows(chart: dict) -> list[list[str]]:
    return [[p["name"], p["sign"], p["degree_dms"], f"{p['nakshatra']} ({p['pada']})",
             p["nakshatra_lord"], str(p["house"]), "R" if p["retrograde"] else "",
             "yes" if p["combust"] else "", p["dignity"], p["navamsa"]]
            for p in chart["planets"]]


def dasha_balance_text(chart: dict) -> str:
    bal = chart["dasha_balance"]
    return (f"Moon in {bal['nakshatra']}: balance of {bal['lord']} mahadasha at birth "
            f"{bal['years']:.2f} years.")


def current_dasha_text(chart: dict, strong: Callable[[str], str] = _plain) -> str | None:
    cur = chart["current_dasha"]
    if not cur:
        return None
    return (f"Current ({cur['date']}): "
            f"{strong(cur['mahadasha'] + ' / ' + str(cur.get('antardasha', '?')))}"
            f" (maha {cur['maha_start']} to {cur['maha_end']}; antar "
            f"{cur.get('antar_start', '?')} to {cur.get('antar_end', '?')}).")


def mahadasha_rows(chart: dict) -> list[tuple[list[str], bool]]:
    """([lord, start, end, years], is_current) per mahadasha."""
    cur = chart["current_dasha"]
    return [([m["lord"], m["start"], m["end"], f"{m['years']:.2f}"],
             bool(cur and m["lord"] == cur["mahadasha"] and m["start"] == cur["maha_start"]))
            for m in chart["mahadashas"]]


def antardasha_rows(chart: dict) -> tuple[str, list[tuple[list[str], bool]]] | None:
    """(mahadasha lord, [([maha/antar, start, end], is_current)]) for the current mahadasha."""
    cur = chart["current_dasha"]
    if not cur:
        return None
    cm = next(m for m in chart["mahadashas"] if m["start"] == cur["maha_start"])
    return cm["lord"], [([f"{cm['lord']}/{a['lord']}", a["start"], a["end"]],
                         a["lord"] == cur.get("antardasha")) for a in cm["antardashas"]]


def mangal_notes(chart: dict) -> list[str]:
    return [v["note"] for v in chart["mangal_dosha"].values()]


# ---------------------------------------------------------------- match report

def moon_facts(data: dict) -> list[tuple[str, str]]:
    """Key Moon/lagna facts of one person for the match report."""
    c = data["chart"]
    m = next(p for p in c["planets"] if p["name"] == "Moon")
    lg = c["lagna"]
    return [
        ("Born", f"{data['input']['date']} {data['input']['time']} ({data['timezone']['offset']})"),
        ("Moon", f"{m['sign']} {m['degree_dms']}, {m['nakshatra']} pada {m['pada']}"),
        ("Lagna", f"{lg['sign']} {lg['degree_dms']}, {lg['nakshatra']} pada {lg['pada']}"),
    ]


def koota_rows(res: dict) -> list[list[str]]:
    return [[x["koota"], f"{x['score']:g}", str(x["max"]), x["reason"]] for x in res["kootas"]]


def match_doshas(res: dict) -> list[tuple[str, str]]:
    """(name, explanation) for each flagged dosha."""
    out = []
    if res["nadi_dosha"]:
        out.append(("Nadi dosha", "same Nadi"))
    if res["bhakoot_dosha"]:
        out.append(("Bhakoot dosha", "2/12, 5/9 or 6/8 sign relation"))
    return out
