"""Fetch V1 reference positions from JPL Horizons into fixtures/v1/horizons.json.

V1 (astronomical accuracy) reference: geocentric apparent ecliptic longitude/latitude of date
(Horizons observer quantity 31, IAU76/80 ecliptic of date), tropical. Run from the repo root:
    uv run --project reference/python python tools/fixtures/fetch_horizons.py

Each value is stored with its exact query URL and the retrieval date so the test is offline and
the reference can be re-checked by hand.
"""

from __future__ import annotations

import json
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

API = "https://ssd.jpl.nasa.gov/api/horizons.api"
# (name, Horizons id, SE body id)
BODIES = [("sun", "10", 0), ("moon", "301", 1), ("venus", "299", 3), ("mars", "499", 4),
          ("jupiter", "599", 5), ("saturn", "699", 6)]
# 2024-01-01 00:00 UT and 2000-01-01 12:00 UT (JD, UT)
EPOCHS = [2460310.5, 2451545.0]
OUT = Path(__file__).resolve().parents[2] / "fixtures" / "v1" / "horizons.json"


def query_url(hid: str, jd: float) -> str:
    params = {
        "format": "json", "COMMAND": f"'{hid}'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
        "EPHEM_TYPE": "'OBSERVER'", "CENTER": "'500@399'", "TLIST": f"'{jd}'",
        "TLIST_TYPE": "'JD'", "TIME_TYPE": "'UT'", "QUANTITIES": "'31'", "ANG_FORMAT": "'DEG'",
        "EXTRA_PREC": "'YES'", "CSV_FORMAT": "'YES'",
    }
    return API + "?" + urllib.parse.urlencode(params, safe="'")


def fetch(url: str) -> tuple[float, float, str]:
    with urllib.request.urlopen(url, timeout=60) as resp:
        payload = json.load(resp)
    text = payload["result"]
    if "$$SOE" not in text:
        raise SystemExit(f"Horizons returned no ephemeris for {url}:\n{text[:2000]}")
    row = text.split("$$SOE", 1)[1].split("$$EOE", 1)[0].strip().splitlines()[0]
    cols = [c.strip() for c in row.split(",")]
    # CSV columns: date/JDUT, solar-presence flag, lunar-presence flag, ObsEcLon, ObsEcLat
    lon, lat = float(cols[-3]), float(cols[-2])
    return lon, lat, row


def main() -> None:
    points = []
    for jd in EPOCHS:
        for name, hid, se_id in BODIES:
            url = query_url(hid, jd)
            lon, lat, row = fetch(url)
            points.append({"body": name, "seBody": se_id, "horizonsId": hid, "jdUt": jd,
                           "lon": lon, "lat": lat, "row": row, "url": url})
            print(f"{name:8s} jd {jd}: lon {lon} lat {lat}")
    data = {
        "contract": "V1 astronomical accuracy (independent reference)",
        "source": "JPL Horizons API, observer table quantity 31: geocentric apparent ecliptic "
                  "longitude/latitude of date (IAU76/80), tropical; TIME_TYPE=UT",
        "retrieved": date.today().isoformat(),
        "generator": "tools/fixtures/fetch_horizons.py",
        "points": points,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
