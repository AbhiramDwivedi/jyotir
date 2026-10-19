"""Markdown rendering of a saved chart dict (South Indian grids)."""

from __future__ import annotations

import textwrap

from .chart import PLANET_ABBR, SIGN_ABBR, SIGNS

# South Indian layout: fixed signs, Pisces top-left, clockwise. None = centre.
SOUTH_GRID = [
    [11, 0, 1, 2],
    [10, None, None, 3],
    [9, None, None, 4],
    [8, 7, 6, 5],
]
CELL_W = 13


def south_indian_grid(lagna_sign: int, placements: dict[int, list[str]], title: str) -> str:
    """4x4 text grid. placements: sign index -> labels."""
    cells: dict[int, list[str]] = {}
    for s in range(12):
        items = (["Asc"] if s == lagna_sign else []) + placements.get(s, [])
        lines = [SIGN_ABBR[s]] + textwrap.wrap(" ".join(items), CELL_W - 2)
        cells[s] = lines
    sep = "+" + "+".join(["-" * CELL_W] * 4) + "+"
    mid_sep = "+" + "-" * CELL_W + "+" + " " * (CELL_W * 2 + 1) + "+" + "-" * CELL_W + "+"
    out = [sep]
    for r, row in enumerate(SOUTH_GRID):
        h = max(3, *(len(cells[s]) for s in row if s is not None))
        for i in range(h):
            parts = []
            for c, s in enumerate(row):
                if s is None:
                    continue
                parts.append((cells[s][i] if i < len(cells[s]) else "").ljust(CELL_W - 1))
            if row[1] is None:
                centre = ""
                if r == 1 and i == h - 1:
                    centre = title
                elif r == 2 and i == 0:
                    centre = "(South Indian)"
                out.append(f"| {parts[0]}|{centre.center(CELL_W * 2 + 1)}| {parts[1]}|")
            else:
                out.append("| " + "| ".join(parts) + "|")
        if r == 0 or r == 3:
            out.append(sep)
        elif r == 1:
            out.append(mid_sep)
        else:
            out.append(sep)
    return "\n".join(out)


def _label(p: dict) -> str:
    lab = PLANET_ABBR[p["name"]]
    if p["retrograde"] and p["name"] not in ("Rahu", "Ketu"):
        lab += "(R)"
    return lab


def render_chart(data: dict) -> str:
    inp, place, tz, c = data["input"], data["place"], data["timezone"], data["chart"]
    lagna = c["lagna"]
    L = []
    L.append(f"# Birth chart: {inp['name']}")
    L.append("")
    L.append(f"- **Born:** {inp['date']} {inp['time']} local ({tz['label']}, {tz['offset']})")
    L.append(f"- **UTC:** {c['utc']}  (JD UT {c['jd_ut']:.6f})")
    L.append(f"- **Place:** {place['display']}  (lat {place['lat']:.4f}, lon {place['lon']:.4f};"
             f" source: {place['source']})")
    L.append(f"- **Time zone:** {tz['zone']} via {tz['source']}, offset used {tz['offset']}")
    L.append(f"- **Ayanamsa:** Lahiri {c['ayanamsa_dms']} ({c['ayanamsa']:.4f} deg);"
             f" whole-sign houses; {c['node_type']} node")
    L.append(f"- **Lagna:** {lagna['sign']} {lagna['degree_dms']}, {lagna['nakshatra']}"
             f" pada {lagna['pada']} (lord {lagna['nakshatra_lord']}); navamsa {lagna['navamsa']}")
    L.append("")
    L.append("## Planets")
    L.append("")
    L.append("| Planet | Sign | Degree | Nakshatra (pada) | Nak. lord | House | R | Combust "
             "| Dignity | D9 |")
    L.append("|---|---|---|---|---|---|---|---|---|---|")
    for p in c["planets"]:
        L.append(f"| {p['name']} | {p['sign']} | {p['degree_dms']} | {p['nakshatra']} "
                 f"({p['pada']}) | {p['nakshatra_lord']} | {p['house']} | "
                 f"{'R' if p['retrograde'] else ''} | {'yes' if p['combust'] else ''} | "
                 f"{p['dignity']} | {p['navamsa']} |")
    L.append("")

    d1: dict[int, list[str]] = {}
    d9: dict[int, list[str]] = {}
    for p in c["planets"]:
        d1.setdefault(p["sign_index"], []).append(_label(p))
        d9.setdefault(SIGNS.index(p["navamsa"]), []).append(PLANET_ABBR[p["name"]])
    L.append("## Rasi chart (D1)")
    L.append("")
    L.append("```")
    L.append(south_indian_grid(lagna["sign_index"], d1, "D1 Rasi"))
    L.append("```")
    L.append("")
    L.append("## Navamsa chart (D9)")
    L.append("")
    L.append("```")
    L.append(south_indian_grid(SIGNS.index(lagna["navamsa"]), d9, "D9 Navamsa"))
    L.append("```")
    L.append("")

    bal = c["dasha_balance"]
    cur = c["current_dasha"]
    L.append("## Vimshottari dasha")
    L.append("")
    L.append(f"Moon in {bal['nakshatra']}: balance of {bal['lord']} mahadasha at birth "
             f"{bal['years']:.2f} years.")
    if cur:
        L.append(f"Current ({cur['date']}): **{cur['mahadasha']} / {cur.get('antardasha', '?')}**"
                 f" (maha {cur['maha_start']} to {cur['maha_end']}; antar "
                 f"{cur.get('antar_start', '?')} to {cur.get('antar_end', '?')}).")
    L.append("")
    L.append("| Mahadasha | Start | End | Years |")
    L.append("|---|---|---|---|")
    for m in c["mahadashas"]:
        mark = " (current)" if cur and m["lord"] == cur["mahadasha"] and m["start"] == cur["maha_start"] else ""
        L.append(f"| {m['lord']}{mark} | {m['start']} | {m['end']} | {m['years']:.2f} |")
    L.append("")
    if cur:
        cm = next(m for m in c["mahadashas"] if m["start"] == cur["maha_start"])
        L.append(f"### Antardashas of {cm['lord']} mahadasha")
        L.append("")
        L.append("| Antardasha | Start | End |")
        L.append("|---|---|---|")
        for a in cm["antardashas"]:
            mark = " (current)" if a["lord"] == cur.get("antardasha") else ""
            L.append(f"| {cm['lord']}/{a['lord']}{mark} | {a['start']} | {a['end']} |")
        L.append("")

    L.append("## Mangal dosha")
    L.append("")
    for ref, v in c["mangal_dosha"].items():
        L.append(f"- {v['note']}")
    L.append("")
    L.append("_Notes only: houses 1, 2, 4, 7, 8, 12 counted separately from lagna, Moon and "
             "Venus; no cancellation rules applied._")
    L.append("")
    return "\n".join(L)
