# horoscope

Vedic (Jyotish) birth-chart engine. Run `uv run horoscope chart ...` / `uv run horoscope match GROOM BRIDE`. Tests: `uv run pytest -q`.

## Conventions (fixed; do not change without asking)
- Sidereal zodiac, Lahiri (Chitrapaksha) ayanamsa: `swe.set_sid_mode(swe.SIDM_LAHIRI)`, flags `FLG_SIDEREAL | FLG_SPEED | FLG_MOSEPH` (built-in Moshier ephemeris, no data files).
- Rahu = mean node by default (`--true-node` for the true node). Ketu = Rahu + 180.
- Houses: whole-sign from the lagna (ascendant sign = house 1). Ascendant via `swe.houses_ex(jd, lat, lon, b'W', swe.FLG_SIDEREAL)`.
- Planets: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (no outer planets).
- Time zones: historically correct offset from `zoneinfo` (needs `tzdata` on Windows). `--tz` accepts an IANA name, a fixed offset like `+05:30`, or `LMT` (longitude/15 h).
- Outputs go to `charts/`, the geocode cache to `data/places.json` (both git-ignored).

## Layout
- `horoscope/place.py` geocoding + timezone; `chart.py` computation; `render.py` Markdown (South Indian grid); `match.py` Ashtakoota Guna Milan; `cli.py` entry point.
- Tests check against independent facts (published charts, textbook tables), never the code's own output.
