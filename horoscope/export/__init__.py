"""Exporter registry: (kind, format) -> function(data, path, **opts) -> Path.

kind "chart": data is the saved chart dict (cli.build_chart output / charts/<slug>.json).
kind "match": data is {"groom": chart dict, "bride": chart dict, "result": guna_milan dict}.

Entries are "module:function" strings, so a format's dependencies (reportlab for PDF)
load only when that format is used. Exporters must not import chart.py / place.py /
swisseph: the dicts above are the whole contract.
"""

from __future__ import annotations

from collections.abc import Callable
from importlib import import_module
from pathlib import Path

Exporter = Callable[..., Path]   # (data, path, **opts) -> path

_REGISTRY: dict[tuple[str, str], str] = {
    ("chart", "markdown"): "horoscope.export.markdown:export_chart",
    ("match", "markdown"): "horoscope.export.markdown:export_match",
    ("chart", "pdf"): "horoscope.export.pdf:export_chart",
    ("match", "pdf"): "horoscope.export.pdf:export_match",
}


class ExportError(RuntimeError):
    """An exporter cannot run (unknown format, missing optional library)."""


def formats(kind: str = "chart") -> list[str]:
    return sorted(f for k, f in _REGISTRY if k == kind)


def get_exporter(kind: str, fmt: str) -> Exporter:
    try:
        target = _REGISTRY[(kind, fmt)]
    except KeyError:
        raise ExportError(f"no {kind} exporter for format {fmt!r}; "
                          f"known: {', '.join(formats(kind))}") from None
    mod, func = target.split(":")
    return getattr(import_module(mod), func)


def export(kind: str, fmt: str, data: dict, path: str | Path, **opts) -> Path:
    """opts are format options, e.g. style="north"|"south" (see horoscope.styles)."""
    return get_exporter(kind, fmt)(data, Path(path), **opts)
