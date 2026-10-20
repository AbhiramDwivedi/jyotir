"""Markdown exporter: thin wrapper over render.py."""

from __future__ import annotations

from pathlib import Path

from ..render import render_chart, render_match
from ..styles import DEFAULT_STYLE


def export_chart(data: dict, path: Path, style: str = DEFAULT_STYLE) -> Path:
    path.write_text(render_chart(data, style), encoding="utf-8")
    return path


def export_match(data: dict, path: Path, **_opts) -> Path:
    md = render_match(data["groom"]["input"]["name"], data["bride"]["input"]["name"],
                      data["result"])
    path.write_text(md, encoding="utf-8")
    return path
