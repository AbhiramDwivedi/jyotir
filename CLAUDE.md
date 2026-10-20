# horoscope

Vedic (Jyotish) birth-chart engine. Run `uv run horoscope chart ... [--style north|south] [--pdf]` / `uv run horoscope match GROOM BRIDE [--pdf]` / `uv run horoscope pdf SLUG [--style ...] [-o PATH]`. Tests: `uv run pytest -q`.

## Conventions (fixed; do not change without asking)

- Sidereal zodiac, Lahiri (Chitrapaksha) ayanamsa: `swe.set_sid_mode(swe.SIDM_LAHIRI)`, flags `FLG_SIDEREAL | FLG_SPEED | FLG_MOSEPH` (built-in Moshier ephemeris, no data files).
- Rahu = mean node by default (`--true-node` for the true node). Ketu = Rahu + 180.
- Houses: whole-sign from the lagna (ascendant sign = house 1). Ascendant via `swe.houses_ex(jd, lat, lon, b'W', swe.FLG_SIDEREAL)`.
- Planets: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (no outer planets).
- Time zones: historically correct offset from `zoneinfo` (needs `tzdata` on Windows). `--tz` accepts an IANA name, a fixed offset like `+05:30`, or `LMT` (longitude/15 h).
- North Indian conventions throughout: Ashtakoota Guna Milan with the standard North Indian tables; mangal dosha = Mars in houses 1, 4, 7, 8, 12 (North Indian set, no house 2), counted separately from lagna, Moon and Venus, no cancellations.
- Chart style is presentation only and independent of the conventions above: North Indian diamond is the default, South Indian grid is available (`--style south`).
- Outputs go to `charts/`, the geocode cache to `data/places.json` (both git-ignored).

## Layout

- `horoscope/place.py` geocoding + timezone; `chart.py` computation; `match.py` Ashtakoota Guna Milan; `cli.py` entry point.
- Presentation works only on the saved chart dict and the guna_milan result dict, never on chart.py/place.py/swisseph (a test enforces this): `signs.py` pure name constants; `view.py` shared formatting (rows, labels, placements); `styles/` the `ChartStyle` interface (`base.py`) with `north.py` / `south.py` implementations and the registry `get_style()` - each owns its geometry, Markdown form and PDF drawing, so no style branches elsewhere; `render.py` Markdown.
- `export/` exporter registry (`export(kind, fmt, data, path, **opts)`): `markdown.py`, `pdf/` (reportlab, imported lazily: `theme.py` fonts/colours/footer, `document.py` assembly).
- Tests check against independent facts (published charts, textbook tables), never the code's own output.
