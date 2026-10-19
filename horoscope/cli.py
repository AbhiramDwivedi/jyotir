"""Command line: `horoscope chart ...`, `horoscope match GROOM BRIDE`, `horoscope pdf SLUG`."""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

from .chart import compute_chart
from .export import ExportError, export
from .match import guna_milan, moon_of, render_match
from .place import ROOT, resolve_place, resolve_timezone, to_utc
from .render import render_chart
from .styles import DEFAULT_STYLE, names as style_names

CHARTS_DIR = ROOT / "charts"


def slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s or "chart"


def _parse_time(t: str) -> tuple[int, int, int]:
    parts = [int(x) for x in t.split(":")]
    if len(parts) not in (2, 3):
        raise argparse.ArgumentTypeError("time must be HH:MM or HH:MM:SS")
    return parts[0], parts[1], parts[2] if len(parts) == 3 else 0


def build_chart(name: str, date_s: str, time_s: str, place: str | None = None,
                lat: float | None = None, lon: float | None = None, tz: str | None = None,
                true_node: bool = False) -> dict:
    y, mo, d = (int(x) for x in date_s.split("-"))
    h, mi, s = _parse_time(time_s)
    local = datetime(y, mo, d, h, mi, s)
    p = resolve_place(place, lat, lon)
    tzi = resolve_timezone(local, p.lat, p.lon, tz)
    utc = to_utc(local, tzi)
    chart = compute_chart(local, utc, p.lat, p.lon, true_node=true_node)
    return {
        "input": {"name": name, "date": date_s, "time": time_s, "place": place,
                  "lat": lat, "lon": lon, "tz": tz, "true_node": true_node},
        "place": {"display": p.display, "lat": p.lat, "lon": p.lon, "source": p.source},
        "timezone": {"zone": tzi.zone, "label": tzi.label, "offset": tzi.offset_str,
                     "offset_seconds": tzi.offset_seconds, "source": tzi.source},
        "chart": chart.to_dict(),
    }


def cmd_chart(a: argparse.Namespace) -> int:
    if a.place is None and (a.lat is None or a.lon is None):
        print("error: give --place or both --lat and --lon", file=sys.stderr)
        return 2
    data = build_chart(a.name, a.date, a.time, a.place, a.lat, a.lon, a.tz, a.true_node)
    slug = slugify(a.name)
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    md = render_chart(data, a.style)
    (CHARTS_DIR / f"{slug}.json").write_text(json.dumps(data, indent=2, ensure_ascii=False),
                                             encoding="utf-8")
    (CHARTS_DIR / f"{slug}.md").write_text(md, encoding="utf-8")
    print(md)
    print(f"Saved charts/{slug}.json and charts/{slug}.md")
    if a.pdf:
        return _write_pdf("chart", data, CHARTS_DIR / f"{slug}.pdf", style=a.style)
    return 0


def _write_pdf(kind: str, data: dict, path: Path, **opts) -> int:
    try:
        export(kind, "pdf", data, path, **opts)
    except ExportError as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    print(f"Saved {_rel(path)}")
    return 0


def _rel(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


def _load(slug: str) -> dict:
    path = CHARTS_DIR / f"{slug}.json"
    if not path.exists():
        raise SystemExit(f"error: no saved chart {path} (run `horoscope chart` first)")
    return json.loads(path.read_text(encoding="utf-8"))


def cmd_match(a: argparse.Namespace) -> int:
    g, b = _load(a.groom), _load(a.bride)
    res = guna_milan(moon_of(g), moon_of(b))
    md = render_match(g["input"]["name"], b["input"]["name"], res)
    out = CHARTS_DIR / f"match_{a.groom}_{a.bride}.md"
    out.write_text(md, encoding="utf-8")
    print(md)
    print(f"Saved charts/{out.name}")
    if a.pdf:
        return _write_pdf("match", {"groom": g, "bride": b, "result": res},
                          out.with_suffix(".pdf"))
    return 0


def cmd_pdf(a: argparse.Namespace) -> int:
    out = Path(a.output) if a.output else CHARTS_DIR / f"{a.slug}.pdf"
    return _write_pdf("chart", _load(a.slug), out, style=a.style)


def _style_arg(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--style", choices=style_names(), default=DEFAULT_STYLE,
                        help=f"chart diagram style (default {DEFAULT_STYLE})")


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="horoscope", description="Vedic birth charts (Lahiri)")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("chart", help="compute and save a birth chart")
    c.add_argument("--name", required=True)
    c.add_argument("--date", required=True, help="YYYY-MM-DD")
    c.add_argument("--time", required=True, help="HH:MM[:SS] local time")
    c.add_argument("--place", help='"City, Country" (geocoded, cached)')
    c.add_argument("--lat", type=float)
    c.add_argument("--lon", type=float)
    c.add_argument("--tz", help="IANA zone, fixed offset like +05:30, or LMT")
    c.add_argument("--true-node", action="store_true", help="use true node for Rahu/Ketu")
    _style_arg(c)
    c.add_argument("--pdf", action="store_true", help="also write charts/<slug>.pdf")
    c.set_defaults(func=cmd_chart)

    m = sub.add_parser("match", help="Ashtakoota Guna Milan between two saved charts")
    m.add_argument("groom", help="groom chart slug")
    m.add_argument("bride", help="bride chart slug")
    m.add_argument("--pdf", action="store_true", help="also write the match report as PDF")
    m.set_defaults(func=cmd_match)

    p = sub.add_parser("pdf", help="write a PDF for a saved chart")
    p.add_argument("slug", help="chart slug (charts/<slug>.json)")
    _style_arg(p)
    p.add_argument("-o", "--output", help="output path (default charts/<slug>.pdf)")
    p.set_defaults(func=cmd_pdf)

    a = ap.parse_args(argv)
    return a.func(a)


if __name__ == "__main__":
    raise SystemExit(main())
