"""Chart-style registry. North Indian is the default; South Indian is available."""

from __future__ import annotations

from .base import Cell, ChartStyle
from .north import NorthIndian
from .south import SouthIndian

__all__ = ["Cell", "ChartStyle", "DEFAULT_STYLE", "get_style", "names"]

DEFAULT_STYLE = "north"
_STYLES: dict[str, ChartStyle] = {s.name: s for s in (NorthIndian(), SouthIndian())}


def names() -> list[str]:
    return list(_STYLES)


def get_style(name: str = DEFAULT_STYLE) -> ChartStyle:
    try:
        return _STYLES[name]
    except KeyError:
        raise ValueError(f"unknown chart style {name!r}; choose from {', '.join(_STYLES)}") from None
