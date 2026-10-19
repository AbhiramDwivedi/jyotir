"""Markdown rendering of a saved chart dict and a Guna Milan result.

Chart diagrams come from the ChartStyle interface (horoscope.styles); North by default.
"""

from __future__ import annotations

from . import view
from .styles import DEFAULT_STYLE, get_style


def _table(headers: list[str], rows: list[list[str]]) -> list[str]:
    return (["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
            + ["| " + " | ".join(r) + " |" for r in rows])


def render_chart(data: dict, style: str = DEFAULT_STYLE) -> str:
    inp, c = data["input"], data["chart"]
    L = [f"# Birth chart: {inp['name']}", ""]
    L += [f"- **{k}:** {v}" for k, v in view.birth_details(data)]
    L += ["", "## Planets", ""]
    L += _table(view.PLANET_HEADERS, view.planet_rows(c))
    L.append("")
    st = get_style(style)
    for div, heading, title in view.DIVISIONS:
        block = st.markdown(view.lagna_sign(c, div), view.placements(c, div), title)
        L += [f"## {heading}", "", block, ""]

    L += ["## Vimshottari dasha", "", view.dasha_balance_text(c)]
    cur = view.current_dasha_text(c, strong=lambda s: f"**{s}**")
    if cur:
        L.append(cur)
    L += ["", "| Mahadasha | Start | End | Years |", "|---|---|---|---|"]
    for (lord, start, end, years), current in view.mahadasha_rows(c):
        L.append(f"| {lord}{' (current)' if current else ''} | {start} | {end} | {years} |")
    L.append("")
    antar = view.antardasha_rows(c)
    if antar:
        lord, rows = antar
        L += [f"### Antardashas of {lord} mahadasha", "", "| Antardasha | Start | End |",
              "|---|---|---|"]
        for (label, start, end), current in rows:
            L.append(f"| {label}{' (current)' if current else ''} | {start} | {end} |")
        L.append("")

    L += ["## Mangal dosha", ""]
    L += [f"- {n}" for n in view.mangal_notes(c)]
    L += ["", f"_{view.MANGAL_FOOTNOTE}_", ""]
    return "\n".join(L)


def render_match(groom_name: str, bride_name: str, res: dict) -> str:
    L = [f"# Guna Milan: {groom_name} (groom) x {bride_name} (bride)", ""]
    L.append(f"- Groom Moon: {res['groom']['sign']}, {res['groom']['nakshatra']}")
    L.append(f"- Bride Moon: {res['bride']['sign']}, {res['bride']['nakshatra']}")
    L.append("")
    L += _table(["Koota", "Score", "Max", "Reason"], view.koota_rows(res))
    L.append(f"| **Total** | **{res['total']:g}** | **36** | |")
    L.append("")
    flags = [f"**{name}** ({why})" for name, why in view.match_doshas(res)]
    L.append("Doshas: " + (", ".join(flags) if flags else "none flagged") + ".")
    L.append("")
    L.append(f"_{view.MATCH_CAVEAT}_")
    L.append("")
    return "\n".join(L)
