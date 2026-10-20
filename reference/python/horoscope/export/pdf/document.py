"""Assembly of the chart and match-report PDFs from the saved dicts (via view.py)."""

from __future__ import annotations

from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.platypus import (KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table)

from ... import view
from ...styles import ChartStyle
from . import theme as T


def _p(text: str, style=T.BODY) -> Paragraph:
    return Paragraph(escape(text), style)


def _doc(path: Path, title: str) -> SimpleDocTemplate:
    path.parent.mkdir(parents=True, exist_ok=True)
    return SimpleDocTemplate(str(path), pagesize=T.PAGE, title=title, author="horoscope",
                             leftMargin=T.MARGIN, rightMargin=T.MARGIN,
                             topMargin=T.MARGIN, bottomMargin=T.MARGIN + 6)


def _details_table(pairs: list[tuple[str, str]], label_w: float = 70) -> Table:
    rows = [[_p(k, T.CELL_BOLD), _p(v, T.CELL)] for k, v in pairs]
    t = Table(rows, colWidths=[label_w, T.FRAME_W - label_w], hAlign="LEFT")
    t.setStyle(T.table_style([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 1.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


def _grid(headers: list[str], rows: list[list], widths: list[float],
          highlight: list[int] = (), extra: list | None = None) -> Table:
    t = Table([headers] + rows, colWidths=widths, hAlign="LEFT", repeatRows=1)
    cmds = T.grid_table_style()
    for i in highlight:
        cmds += [("BACKGROUND", (0, i + 1), (-1, i + 1), T.HIGHLIGHT),
                 ("FONT", (0, i + 1), (-1, i + 1), T.BOLD, 8.5)]
    t.setStyle(T.table_style(cmds + (extra or [])))
    return t


def _charts_row(c: dict, style: ChartStyle) -> Table:
    size = (T.FRAME_W - 30) / 2
    drawings = [style.drawing(view.lagna_sign(c, div), view.placements(c, div), title,
                              size, T)
                for div, _heading, title in view.DIVISIONS]
    t = Table([drawings], colWidths=[size + 15, size + 15])
    t.setStyle(T.table_style([("ALIGN", (0, 0), (-1, -1), "CENTER"),
                              ("LEFTPADDING", (0, 0), (-1, -1), 0),
                              ("RIGHTPADDING", (0, 0), (-1, -1), 0)]))
    return t


def build_chart_pdf(data: dict, path: Path, style: ChartStyle) -> Path:
    inp, c = data["input"], data["chart"]
    S: list = [
        _p(f"Birth chart: {inp['name']}", T.TITLE),
        _p(f"Vedic sidereal chart · Lahiri ayanamsa · {style.label} style", T.SUBTITLE),
        _details_table(view.birth_details(data)),
        Spacer(1, 10),
        _charts_row(c, style),
        Spacer(1, 4),
    ]

    planet_w = [46, 54, 46, 92, 44, 32, 16, 42, 52, 0]
    planet_w[-1] = T.FRAME_W - sum(planet_w)
    S += [KeepTogether([_p("Planets", T.H2),
                        _grid(view.PLANET_HEADERS, view.planet_rows(c), planet_w,
                              extra=[("ALIGN", (5, 0), (7, -1), "CENTER")])])]

    dasha: list = [_p("Vimshottari dasha", T.H2), _p(view.dasha_balance_text(c))]
    cur = view.current_dasha_text(c, strong=lambda s: f"<b>{escape(s)}</b>")
    if cur:
        dasha.append(Paragraph(cur, T.BODY))
    rows = view.mahadasha_rows(c)
    dasha += [Spacer(1, 6),
              _grid(["Mahadasha", "Start", "End", "Years"], [r for r, _ in rows],
                    [110, 90, 90, 50], highlight=[i for i, (_, cur_) in enumerate(rows) if cur_],
                    extra=[("ALIGN", (3, 0), (3, -1), "RIGHT")])]
    S.append(KeepTogether(dasha))

    antar = view.antardasha_rows(c)
    if antar:
        lord, arows = antar
        S.append(KeepTogether([
            _p(f"Antardashas of {lord} mahadasha", T.H3),
            _grid(["Antardasha", "Start", "End"], [r for r, _ in arows], [110, 90, 90],
                  highlight=[i for i, (_, cur_) in enumerate(arows) if cur_]),
        ]))

    S.append(KeepTogether([_p("Mangal dosha", T.H2)]
                          + [_p(f"•  {n}") for n in view.mangal_notes(c)]
                          + [_p(view.MANGAL_FOOTNOTE, T.NOTE)]))

    _doc(path, f"Birth chart: {inp['name']}").build(
        S, canvasmaker=T.numbered_canvas(view.conventions(c)))
    return path


def build_match_pdf(data: dict, path: Path) -> Path:
    g, b, res = data["groom"], data["bride"], data["result"]
    gn, bn = g["input"]["name"], b["input"]["name"]
    S: list = [
        _p(f"Guna Milan: {gn} × {bn}", T.TITLE),
        _p("Ashtakoota compatibility (Moon-based, 36 points) · groom × bride", T.SUBTITLE),
    ]

    half = T.FRAME_W / 2
    people = []
    for role, person in (("Groom", g), ("Bride", b)):
        people.append([_p(f"{role}: {person['input']['name']}", T.H3)]
                      + [Paragraph(f"<b>{escape(k)}:</b> {escape(v)}", T.CELL)
                         for k, v in view.moon_facts(person)])
    t = Table([people], colWidths=[half, half])
    t.setStyle(T.table_style([("VALIGN", (0, 0), (-1, -1), "TOP"),
                              ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    S += [t, Spacer(1, 10)]

    S += [Paragraph(f"{res['total']:g} <font size=13 color='#5b6170'>/ {res['max']}</font>",
                    T.BIG), Spacer(1, 6)]

    rows = [[x[0], x[1], x[2], _p(x[3], T.CELL)] for x in view.koota_rows(res)]
    rows.append(["Total", f"{res['total']:g}", str(res["max"]), ""])
    S += [_p("Koota scores", T.H2),
          _grid(["Koota", "Score", "Max", "Reason"], rows, [80, 42, 36, T.FRAME_W - 158],
                extra=[("ALIGN", (1, 0), (2, -1), "CENTER"),
                       ("FONT", (0, -1), (-1, -1), T.BOLD, 8.5),
                       ("BACKGROUND", (0, -1), (-1, -1), T.HEAD_BG)])]

    doshas = view.match_doshas(res)
    S.append(_p("Doshas", T.H2))
    S.append(Paragraph(", ".join(f"<b>{escape(n)}</b> ({escape(w)})" for n, w in doshas)
                       if doshas else "None flagged.", T.BODY))
    S.append(_p(view.MATCH_CAVEAT, T.NOTE))

    _doc(path, f"Guna Milan: {gn} x {bn}").build(
        S, canvasmaker=T.numbered_canvas(view.conventions(g["chart"])))
    return path
