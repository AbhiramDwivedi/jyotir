"""South Indian style: fixed signs (Pisces top-left, clockwise), lagna marked "Asc".

The Markdown form is the 4x4 ASCII grid render.py has always produced.
"""

from __future__ import annotations

import textwrap
from typing import Any

from ..signs import SIGN_ABBR
from .base import Cell, draw_labels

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


class SouthIndian:
    name = "south"
    label = "South Indian"

    def cells(self, lagna: int) -> list[Cell]:
        return [Cell((r, c), sign, sign == lagna)
                for r, row in enumerate(SOUTH_GRID) for c, sign in enumerate(row)
                if sign is not None]

    def markdown(self, lagna: int, placements: dict[int, list[str]], title: str) -> str:
        return "```\n" + south_indian_grid(lagna, placements, title) + "\n```"

    def drawing(self, lagna: int, placements: dict[int, list[str]], title: str,
                size: float, theme: Any) -> Any:
        from reportlab.graphics.shapes import Drawing, Line, Rect, String

        s = size
        w = s / 4
        d = Drawing(s, s + 17)
        d.add(Rect(0, 0, s, s, fillColor=theme.CHART_BG, strokeColor=theme.INK,
                   strokeWidth=1.1))
        for c in self.cells(lagna):
            r, col = c.key
            x, y = col * w, s - (r + 1) * w          # row 0 is the top row
            d.add(Rect(x, y, w, w, fillColor=None, strokeColor=theme.INK, strokeWidth=0.7))
            d.add(String(x + 3, y + w - 9, SIGN_ABBR[c.sign], fontName=theme.BOLD,
                         fontSize=6.5, fillColor=theme.ACCENT if c.is_lagna else theme.MUTED))
            if c.is_lagna:   # traditional lagna mark: a diagonal across the top-right corner
                d.add(Line(x + w - 14, y + w, x + w, y + w - 14, strokeColor=theme.ACCENT,
                           strokeWidth=0.9))
            draw_labels(d, placements.get(c.sign, []), x + w / 2, y + w / 2 - 3, w - 6,
                        theme, marker="Asc" if c.is_lagna else None)
        d.add(String(s / 2, s / 2 - 3, "South Indian", fontName=theme.FONT, fontSize=7.5,
                     fillColor=theme.MUTED, textAnchor="middle"))
        d.add(String(s / 2, s + 6, title, fontName=theme.BOLD, fontSize=9,
                     fillColor=theme.INK, textAnchor="middle"))
        return d
