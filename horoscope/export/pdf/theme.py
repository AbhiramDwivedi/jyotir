"""Fonts, colours, paragraph/table styles and the page footer for the PDF exporter.

Built-in Helvetica (WinAnsi encoding covers the degree sign and the multiplication sign).
"""

from __future__ import annotations

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import TableStyle

PAGE = A4
MARGIN = 18 * mm
FRAME_W = PAGE[0] - 2 * MARGIN - 12   # minus the 6pt frame padding each side

FONT, BOLD, ITALIC = "Helvetica", "Helvetica-Bold", "Helvetica-Oblique"

INK = colors.HexColor("#1f2430")
MUTED = colors.HexColor("#5b6170")
ACCENT = colors.HexColor("#8a2c1d")      # deep vermilion: headings, lagna marks
RULE = colors.HexColor("#c9c3b6")
CHART_BG = colors.HexColor("#fbf8f1")
HEAD_BG = colors.HexColor("#efe9dc")
HIGHLIGHT = colors.HexColor("#fbe3b8")   # current dasha rows

TITLE = ParagraphStyle("title", fontName=BOLD, fontSize=19, leading=23, textColor=INK,
                       spaceAfter=2)
SUBTITLE = ParagraphStyle("subtitle", fontName=FONT, fontSize=9.5, leading=12,
                          textColor=MUTED, spaceAfter=8)
H2 = ParagraphStyle("h2", fontName=BOLD, fontSize=12.5, leading=16, textColor=ACCENT,
                    spaceBefore=10, spaceAfter=5)
H3 = ParagraphStyle("h3", fontName=BOLD, fontSize=10.5, leading=13, textColor=INK,
                    spaceBefore=8, spaceAfter=4)
BODY = ParagraphStyle("body", fontName=FONT, fontSize=9.5, leading=12.5, textColor=INK,
                      alignment=TA_LEFT)
CELL = ParagraphStyle("cell", parent=BODY, fontSize=8.5, leading=10.5)
CELL_BOLD = ParagraphStyle("cellb", parent=CELL, fontName=BOLD)
NOTE = ParagraphStyle("note", parent=BODY, fontName=ITALIC, fontSize=8.5, leading=11,
                      textColor=MUTED, spaceBefore=4)
BIG = ParagraphStyle("big", fontName=BOLD, fontSize=26, leading=30, textColor=ACCENT)


def grid_table_style(header: bool = True, font_size: float = 8.5) -> list:
    """Base table commands: hairline grid, tinted header row."""
    cmds = [
        ("FONT", (0, 0), (-1, -1), FONT, font_size),
        ("TEXTCOLOR", (0, 0), (-1, -1), INK),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
        ("LINEABOVE", (0, 0), (-1, 0), 0.8, INK),
        ("LINEBELOW", (0, -1), (-1, -1), 0.8, INK),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]
    if header:
        cmds += [("FONT", (0, 0), (-1, 0), BOLD, font_size),
                 ("BACKGROUND", (0, 0), (-1, 0), HEAD_BG),
                 ("LINEBELOW", (0, 0), (-1, 0), 0.8, INK)]
    return cmds


def table_style(cmds: list) -> TableStyle:
    return TableStyle(cmds)


def numbered_canvas(footer_text: str) -> type[Canvas]:
    """Canvas class that writes "page N of M" and footer_text at the bottom of each page."""

    class _NumberedCanvas(Canvas):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._saved: list[dict] = []

        def showPage(self):
            self._saved.append(dict(self.__dict__))
            self._startPage()

        def save(self):
            total = len(self._saved)
            for state in self._saved:
                self.__dict__.update(state)
                self._footer(total)
                super().showPage()
            super().save()

        def _footer(self, total: int) -> None:
            y = MARGIN * 0.55
            self.setStrokeColor(RULE)
            self.setLineWidth(0.5)
            self.line(MARGIN, y + 9, PAGE[0] - MARGIN, y + 9)
            self.setFont(FONT, 7)
            self.setFillColor(MUTED)
            self.drawString(MARGIN, y, footer_text)
            self.drawRightString(PAGE[0] - MARGIN, y, f"page {self._pageNumber} of {total}")

    return _NumberedCanvas
