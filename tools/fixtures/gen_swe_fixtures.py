"""Generate fixtures/v2/swe.json: V2 implementation-fidelity fixtures for packages/swe-wasm.

The oracle is pyswisseph (pinned in reference/python) calling the same Swiss Ephemeris C version
as the WASM build. These fixtures check that the WASM build reproduces pyswisseph bit-for-bit
(within 1e-9 deg); they are NOT evidence that the positions are astronomically correct.

Run from the repo root:
    uv run --project reference/python python tools/fixtures/gen_swe_fixtures.py

Calls mirror reference/python/horoscope/chart.py and the TS wrapper flag-for-flag:
- planets and nodes: calc_ut(jd, body, FLG_SIDEREAL | FLG_SPEED | FLG_MOSEPH), Lahiri
- houses: houses_ex(jd, lat, lon, b'W' / b'S', FLG_SIDEREAL)
- ayanamsa: get_ayanamsa_ex_ut(jd, FLG_MOSEPH), Lahiri
- deltat: deltat(jd)
"""

from __future__ import annotations

import json
import random
from datetime import date
from importlib.metadata import version as dist_version
from pathlib import Path

import swisseph as swe

SEED = 20261019
COUNT = 300
JD_1800 = swe.julday(1800, 1, 1, 0.0, swe.GREG_CAL)
JD_2100 = swe.julday(2100, 12, 31, 24.0, swe.GREG_CAL)
FLAGS = swe.FLG_SIDEREAL | swe.FLG_SPEED | swe.FLG_MOSEPH
BODIES = {
    "sun": swe.SUN,
    "moon": swe.MOON,
    "mercury": swe.MERCURY,
    "venus": swe.VENUS,
    "mars": swe.MARS,
    "jupiter": swe.JUPITER,
    "saturn": swe.SATURN,
    "meanNode": swe.MEAN_NODE,
    "trueNode": swe.TRUE_NODE,
}
OUT = Path(__file__).resolve().parents[2] / "fixtures" / "v2" / "swe.json"


def case(rng: random.Random) -> dict:
    jd = rng.uniform(JD_1800, JD_2100)
    # Stay inside the polar circles: the ascendant is numerically unstable near them.
    lat = rng.uniform(-60.0, 60.0)
    lon = rng.uniform(-180.0, 180.0)
    bodies = {}
    for name, ipl in BODIES.items():
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        xx, retflag = swe.calc_ut(jd, ipl, FLAGS)
        if not retflag & swe.FLG_MOSEPH:
            raise SystemExit(f"MOSHIER_NOT_USED: {name} at jd {jd}: retflag {retflag}")
        bodies[name] = {"lon": xx[0], "lat": xx[1], "lonSpeed": xx[3], "latSpeed": xx[4], "iflag": retflag}
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    cusps_w, ascmc_w = swe.houses_ex(jd, lat, lon, b"W", swe.FLG_SIDEREAL)
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    cusps_s, _ = swe.houses_ex(jd, lat, lon, b"S", swe.FLG_SIDEREAL)
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    aya_flag, aya = swe.get_ayanamsa_ex_ut(jd, swe.FLG_MOSEPH)
    if not aya_flag & swe.FLG_MOSEPH:
        raise SystemExit(f"MOSHIER_NOT_USED: ayanamsa at jd {jd}: retflag {aya_flag}")
    return {
        "jdUt": jd,
        "lat": lat,
        "lon": lon,
        "bodies": bodies,
        "ascendantW": ascmc_w[0],
        "cuspsW": list(cusps_w),
        "cuspsS": list(cusps_s),
        "ayanamsa": aya,
        "deltat": swe.deltat(jd),
    }


def main() -> None:
    rng = random.Random(SEED)
    cases = [case(rng) for _ in range(COUNT)]
    data = {
        "contract": "V2 implementation fidelity (not correctness)",
        "generator": "tools/fixtures/gen_swe_fixtures.py",
        "generated": date.today().isoformat(),
        "seed": SEED,
        "seVersion": swe.version,
        "pyswissephVersion": dist_version("pyswisseph"),
        "ayanamsaMode": swe.SIDM_LAHIRI,
        "calcFlags": FLAGS,
        "housesFlags": swe.FLG_SIDEREAL,
        "ayanamsaFlags": swe.FLG_MOSEPH,
        "cases": cases,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {len(cases)} cases to {OUT} (SE {swe.version}, pyswisseph {data['pyswissephVersion']})")


if __name__ == "__main__":
    main()
