"""Birth-place resolution: geocoding (cached) and historically correct UTC offsets."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
PLACES_CACHE = DATA_DIR / "places.json"

_FIXED_OFFSET = re.compile(r"^(?:UTC|GMT)?([+-])(\d{1,2}):?(\d{2})(?::?(\d{2}))?$", re.I)


@dataclass
class Place:
    query: str | None   # the place string given, or None for explicit lat/lon
    display: str        # human-readable resolved name
    lat: float
    lon: float
    source: str         # "nominatim", "cache" or "coordinates"


@dataclass
class TimeZoneInfo:
    zone: str               # IANA name, "LMT", or "fixed"
    label: str              # e.g. "Asia/Kolkata (IST)", "LMT @ 81.8500E"
    offset_seconds: int     # UTC offset in force at the birth moment
    source: str             # "timezonefinder", "override"

    @property
    def offset_str(self) -> str:
        return format_offset(self.offset_seconds)


def format_offset(seconds: float) -> str:
    sign = "+" if seconds >= 0 else "-"
    s = round(abs(seconds))
    h, rem = divmod(s, 3600)
    m, sec = divmod(rem, 60)
    out = f"UTC{sign}{h:02d}:{m:02d}"
    return out + (f":{sec:02d}" if sec else "")


def _cache_key(query: str) -> str:
    return " ".join(query.lower().split())


def _load_cache(path: Path) -> dict:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {}


def geocode(query: str, cache_path: Path = PLACES_CACHE) -> Place:
    """Resolve a place string to coordinates. Results are cached so repeats are offline."""
    cache = _load_cache(cache_path)
    key = _cache_key(query)
    if key in cache:
        hit = cache[key]
        return Place(query, hit["display"], hit["lat"], hit["lon"], "cache")

    from geopy.geocoders import Nominatim

    loc = Nominatim(user_agent="horoscope-local", timeout=15).geocode(query)
    if loc is None:
        raise ValueError(f"Could not geocode place {query!r}")
    cache[key] = {"display": loc.address, "lat": loc.latitude, "lon": loc.longitude}
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(cache, indent=2, ensure_ascii=False), encoding="utf-8")
    return Place(query, loc.address, loc.latitude, loc.longitude, "nominatim")


def resolve_place(place: str | None = None, lat: float | None = None,
                  lon: float | None = None, cache_path: Path = PLACES_CACHE) -> Place:
    if lat is not None and lon is not None:
        return Place(place, place or f"{lat:.4f}, {lon:.4f}", lat, lon, "coordinates")
    if place:
        return geocode(place, cache_path)
    raise ValueError("Give either a place string or both --lat and --lon")


def resolve_timezone(local_dt: datetime, lat: float, lon: float,
                     tz_override: str | None = None) -> TimeZoneInfo:
    """UTC offset in force at the naive local datetime `local_dt` at (lat, lon).

    tz_override: IANA name, fixed offset ("+05:30", "-0400"), or "LMT" (lon/15 hours).
    """
    if tz_override:
        tz = tz_override.strip()
        if tz.upper() == "LMT":
            secs = round(lon / 15 * 3600)
            ew = "E" if lon >= 0 else "W"
            return TimeZoneInfo("LMT", f"LMT @ {abs(lon):.4f}{ew}", secs, "override")
        m = _FIXED_OFFSET.match(tz)
        if m:
            sign = 1 if m.group(1) == "+" else -1
            secs = sign * (int(m.group(2)) * 3600 + int(m.group(3)) * 60 + int(m.group(4) or 0))
            return TimeZoneInfo("fixed", f"fixed {format_offset(secs)}", secs, "override")
        return _zone_offset(local_dt, tz, "override")

    from timezonefinder import TimezoneFinder

    name = TimezoneFinder().timezone_at(lat=lat, lng=lon)
    if name is None:
        raise ValueError(f"No time zone found for {lat}, {lon}; pass --tz")
    return _zone_offset(local_dt, name, "timezonefinder")


def _zone_offset(local_dt: datetime, name: str, source: str) -> TimeZoneInfo:
    try:
        zi = ZoneInfo(name)
    except ZoneInfoNotFoundError as e:
        raise ValueError(f"Unknown time zone {name!r} (IANA name, +HH:MM, or LMT)") from e
    aware = local_dt.replace(tzinfo=zi, fold=0)
    off = aware.utcoffset()
    assert off is not None
    return TimeZoneInfo(name, f"{name} ({aware.tzname()})", int(off.total_seconds()), source)


def to_utc(local_dt: datetime, tzinfo: TimeZoneInfo) -> datetime:
    """Naive local datetime -> naive UTC datetime."""
    return local_dt - timedelta(seconds=tzinfo.offset_seconds)


def place_dict(p: Place) -> dict:
    return asdict(p)
