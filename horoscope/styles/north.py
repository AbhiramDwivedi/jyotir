"""North Indian style: fixed houses (house 1 = top-centre diamond, then anticlockwise),
signs rotate with the lagna; each house shows its sign number (1 = Aries ... 12 = Pisces).
"""

from __future__ import annotations

from typing import Any

from ..signs import SIGNS
from .base import Cell, draw_labels

# Unit-square geometry (y up). house -> (polygon, text centre, max text width, number pos)
_Q, _H, _T = 0.25, 0.5, 0.75
HOUSES: dict[int, tuple[list[tuple[float, float]], tuple[float, float], float,
                        tuple[float, float]]] = {
    1: ([(_H, 1), (_Q, _T), (_H, _H), (_T, _T)], (_H, 0.76), 0.30, (_H, 0.565)),
    2: ([(0, 1), (_H, 1), (_Q, _T)], (_Q, 0.915), 0.28, (_Q, 0.83)),
    3: ([(0, 1), (_Q, _T), (0, _H)], (0.075, _T), 0.10, (0.175, _T)),
    4: ([(0, _H), (_Q, _T), (_H, _H), (_Q, _Q)], (0.24, _H), 0.30, (0.435, _H)),
    5: ([(0, _H), (_Q, _Q), (0, 0)], (0.075, _Q), 0.10, (0.175, _Q)),
    6: ([(0, 0), (_Q, _Q), (_H, 0)], (_Q, 0.085), 0.28, (_Q, 0.17)),
    7: ([(_H, 0), (_Q, _Q), (_H, _H), (_T, _Q)], (_H, 0.24), 0.30, (_H, 0.435)),
    8: ([(_H, 0), (_T, _Q), (1, 0)], (_T, 0.085), 0.28, (_T, 0.17)),
    9: ([(1, 0), (_T, _Q), (1, _H)], (0.925, _Q), 0.10, (0.825, _Q)),
    10: ([(1, _H), (_T, _Q), (_H, _H), (_T, _T)], (0.76, _H), 0.30, (0.565, _H)),
    11: ([(1, _H), (_T, _T), (1, 1)], (0.925, _T), 0.10, (0.825, _T)),
    12: ([(1, 1), (_T, _T), (_H, 1)], (_T, 0.915), 0.28, (_T, 0.83)),
}


class NorthIndian:
    name = "north"
    label = "North Indian"

    def cells(self, lagna: int) -> list[Cell]:
        return [Cell(h, (lagna + h - 1) % 12, h == 1) for h in range(1, 13)]

    def markdown(self, lagna: int, placements: dict[int, list[str]], title: str) -> str:
        rows = ["North Indian houses: lagna = house 1, whole-sign.", "",
                "| House | Sign | Planets |", "|---|---|---|"]
        for c in self.cells(lagna):
            house = f"{c.key} (Asc)" if c.is_lagna else str(c.key)
            rows.append(f"| {house} | {SIGNS[c.sign]} | {' '.join(placements.get(c.sign, []))} |")
        return "\n".join(rows)

    def drawing(self, lagna: int, placements: dict[int, list[str]], title: str,
                size: float, theme: Any) -> Any:
        from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String

        s = size
        d = Drawing(s, s + 17)
        d.add(Rect(0, 0, s, s, fillColor=theme.CHART_BG, strokeColor=theme.INK,
                   strokeWidth=1.1))
        d.add(Line(0, 0, s, s, strokeColor=theme.INK, strokeWidth=0.7))
        d.add(Line(0, s, s, 0, strokeColor=theme.INK, strokeWidth=0.7))
        d.add(Polygon([s * _H, s, 0, s * _H, s * _H, 0, s, s * _H], fillColor=None,
                      strokeColor=theme.INK, strokeWidth=0.7))
        for c in self.cells(lagna):
            _poly, (cx, cy), max_w, (nx, ny) = HOUSES[c.key]
            d.add(String(nx * s, ny * s - 2.5, str(c.sign + 1), fontName=theme.BOLD,
                         fontSize=7, textAnchor="middle",
                         fillColor=theme.ACCENT if c.is_lagna else theme.MUTED))
            draw_labels(d, placements.get(c.sign, []), cx * s, cy * s, max_w * s, theme,
                        marker="Asc" if c.is_lagna else None)
        d.add(String(s / 2, s + 6, title, fontName=theme.BOLD, fontSize=9,
                     fillColor=theme.INK, textAnchor="middle"))
        return d
