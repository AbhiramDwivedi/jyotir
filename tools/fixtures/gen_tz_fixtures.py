"""Generate fixtures/v2/tz.json: V2 implementation-fidelity fixtures for engine/time.

    uv run --project reference/python python tools/fixtures/gen_tz_fixtures.py

Calls the frozen Python engine's resolve_timezone (reference/python
horoscope/place.py) for deterministic random samples:
  - IANA zones: (zone, naive local datetime) 1900..2100, kept only when the
    local time is unambiguous (zoneinfo fold=0 and fold=1 offsets agree), because
    Python silently takes fold=0 where the TS engine refuses to guess;
  - fixed offsets ("+05:30", "-0400", "+05:53:28");
  - LMT for random longitudes.
zoneinfo reads the PyPI `tzdata` package pinned in reference/python/uv.lock
(on Windows there is no system zoneinfo); its version is recorded so the
test can assert it matches the bundled IANA release.
"""

from __future__ import annotations

import json
import random
import zoneinfo
from datetime import datetime, timedelta
from importlib.metadata import version as dist_version
from pathlib import Path
from zoneinfo import ZoneInfo

import tzdata

from horoscope.place import resolve_timezone

ZONES = [
    "Asia/Kolkata", "Asia/Calcutta", "Asia/Karachi", "Asia/Dhaka", "Asia/Kathmandu",
    "Asia/Colombo", "Asia/Dubai", "Asia/Tehran", "Asia/Shanghai", "Asia/Tokyo",
    "Asia/Singapore", "Asia/Jakarta", "Asia/Manila", "Asia/Jerusalem", "Asia/Gaza",
    "Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Moscow",
    "Europe/Istanbul", "Europe/Lisbon", "Europe/Chisinau", "Africa/Cairo",
    "Africa/Casablanca", "Africa/Johannesburg", "Africa/Lagos", "America/New_York",
    "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Anchorage",
    "America/Sao_Paulo", "America/Santiago", "America/Havana", "America/Winnipeg",
    "America/Edmonton", "America/Vancouver", "Australia/Sydney", "Australia/Lord_Howe",
    "Australia/Adelaide", "Pacific/Auckland", "Pacific/Chatham", "Pacific/Apia",
]
PER_ZONE = 60
SEED = 20261019


def main() -> None:
    rng = random.Random(SEED)
    lo = datetime(1900, 1, 1)
    span = int((datetime(2100, 12, 31, 23, 59, 59) - lo).total_seconds())
    zone_cases = []
    skipped = 0
    for name in ZONES:
        zi = ZoneInfo(name)
        n = 0
        while n < PER_ZONE:
            local = lo + timedelta(seconds=rng.randrange(span))
            o0 = local.replace(tzinfo=zi, fold=0).utcoffset()
            o1 = local.replace(tzinfo=zi, fold=1).utcoffset()
            if o0 != o1:
                skipped += 1
                continue
            info = resolve_timezone(local, 0.0, 0.0, tz_override=name)
            zone_cases.append({"zone": name, "local": local.isoformat(), "offsetSec": info.offset_seconds})
            n += 1
    fixed_cases = []
    for s in ["+05:30", "-0400", "+05:53:28", "UTC+5:21:10", "-03:30", "+0000"]:
        info = resolve_timezone(datetime(1950, 1, 1), 0.0, 0.0, tz_override=s)
        fixed_cases.append({"offset": s, "offsetSec": info.offset_seconds})
    lmt_cases = []
    for _ in range(200):
        lon = round(rng.uniform(-180, 180), 6)
        info = resolve_timezone(datetime(1850, 1, 1), 0.0, lon, tz_override="LMT")
        lmt_cases.append({"lon": lon, "offsetSec": info.offset_seconds})
    out = {
        "generator": "tools/fixtures/gen_tz_fixtures.py",
        "contract": "V2 implementation fidelity vs reference/python resolve_timezone (not correctness evidence)",
        "seed": SEED,
        "pythonTzdata": dist_version("tzdata"),
        "ianaVersion": tzdata.IANA_VERSION,
        "zoneinfoTzpath": list(zoneinfo.TZPATH),
        "skippedAmbiguous": skipped,
        "zones": zone_cases,
        "fixed": fixed_cases,
        "lmt": lmt_cases,
    }
    path = Path(__file__).resolve().parents[2] / "fixtures" / "v2" / "tz.json"
    path.write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {path}: {len(zone_cases)} zone, {len(fixed_cases)} fixed, {len(lmt_cases)} LMT cases; "
          f"tzdata {out['pythonTzdata']} (IANA {out['ianaVersion']}), TZPATH {out['zoneinfoTzpath']}, "
          f"skipped {skipped} ambiguous")


if __name__ == "__main__":
    main()
