"""PDF exporter (reportlab, imported lazily so the core CLI works without it).

    theme.py     fonts, colours, paragraph and table styles, page footer
    document.py  assembly of the chart and match-report documents
Chart diagrams are drawn by the ChartStyle implementations in horoscope.styles.
"""

from __future__ import annotations

from pathlib import Path

from ...styles import DEFAULT_STYLE, get_style
from .. import ExportError


def _document():
    try:
        import reportlab  # noqa: F401
    except ImportError as e:
        raise ExportError("PDF export needs the 'reportlab' package "
                          "(install it with `uv add reportlab`).") from e
    from . import document
    return document


def export_chart(data: dict, path: Path, style: str = DEFAULT_STYLE) -> Path:
    """Write a birth-chart PDF for a saved chart dict; style names a horoscope.styles entry."""
    return _document().build_chart_pdf(data, Path(path), get_style(style))


def export_match(data: dict, path: Path, **_opts) -> Path:
    """Write a Guna Milan PDF. data = {"groom": chart, "bride": chart, "result": guna_milan}."""
    return _document().build_match_pdf(data, Path(path))
