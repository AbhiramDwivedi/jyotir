"""The ChartStyle interface: one place for everything that differs between chart styles.

A style maps a lagna to cells (its placement geometry), renders the Markdown text form
and draws the PDF vector diagram. Callers (render.py, the PDF document) talk only to
this interface. Calculation conventions (houses, mangal dosha...) are not a style concern.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Hashable, Protocol, runtime_checkable


@dataclass(frozen=True)
class Cell:
    """One cell of a chart: key is style-specific (North: house 1..12; South: (row, col))."""
    key: Hashable
    sign: int          # sign index, 0 = Aries
    is_lagna: bool


@runtime_checkable
class ChartStyle(Protocol):
    name: str          # registry key, e.g. "north"
    label: str         # human name, e.g. "North Indian"

    def cells(self, lagna: int) -> list[Cell]:
        """The 12 cells for a chart whose lagna is sign index `lagna`."""
        ...

    def markdown(self, lagna: int, placements: dict[int, list[str]], title: str) -> str:
        """Markdown block (no heading) for one divisional chart."""
        ...

    def drawing(self, lagna: int, placements: dict[int, list[str]], title: str,
                size: float, theme: Any) -> Any:
        """reportlab Drawing of the chart. theme supplies FONT, BOLD and the colours
        INK, MUTED, ACCENT, CHART_BG. reportlab is imported lazily."""
        ...


def pack_lines(labels: list[str], max_width: float, font: str, size: float) -> list[str]:
    """Greedy wrap of labels into lines no wider than max_width points (needs reportlab)."""
    from reportlab.pdfbase.pdfmetrics import stringWidth

    lines: list[str] = []
    for lab in labels:
        if lines and stringWidth(lines[-1] + " " + lab, font, size) <= max_width:
            lines[-1] += " " + lab
        else:
            lines.append(lab)
    return lines


def draw_labels(d: Any, labels: list[str], cx: float, cy: float, max_w: float,
                theme: Any, size: float = 8.0, marker: str | None = None) -> None:
    """Centre wrapped labels on (cx, cy); an optional marker ("Asc") goes on its own
    first line, bold in the accent colour."""
    from reportlab.graphics.shapes import String

    lines = ([marker] if marker else []) + pack_lines(labels, max_w, theme.FONT, size)
    lead = size + 1.5
    top = cy + (len(lines) - 1) * lead / 2
    for i, line in enumerate(lines):
        asc = bool(marker) and i == 0
        d.add(String(cx, top - i * lead - size * 0.35, line,
                     fontName=theme.BOLD if asc else theme.FONT, fontSize=size,
                     fillColor=theme.ACCENT if asc else theme.INK, textAnchor="middle"))
