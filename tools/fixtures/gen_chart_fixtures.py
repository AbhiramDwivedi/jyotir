"""Generate fixtures/v2/chart.json: V2 implementation-fidelity fixtures for packages/engine chart facts.

The oracle is the frozen Python engine (reference/python/horoscope/chart.py) on pyswisseph. These
fixtures check that the TypeScript port reproduces it; they are NOT correctness evidence.

Run from the repo root:
    uv run --project reference/python python tools/fixtures/gen_chart_fixtures.py

Per case (seeded random UTC instant 1800-2100, latitude +-60, any longitude; every 4th case uses the
true node):
- raw sidereal longitudes and speeds, called exactly as chart.compute_chart calls swisseph
  (chart.py rounds its own output to 1e-6 deg, so raw values are taken from the same calls);
- the discrete facts from chart.compute_chart itself: sign, nakshatra, pada, nakshatra lord,
  dignity, combustion, retrograde, house, navamsa sign; lagna sign/nakshatra/pada/navamsa;
- dasha: chart.vimshottari() evaluated with local birth == UTC birth (naive UTC datetime). Only
  then does chart.py's naive-local timedelta arithmetic coincide with UTC arithmetic. The Moon
  longitude it was fed (chart.py passes the 6-decimal rounded value) is stored with it, together
  with the unrounded balance (balanceExact) computed from it by chart.py's own formula (V2-DASHA, 1e-9 y).
"""

from __future__ import annotations

import json
import random
from datetime import date, datetime, timedelta, timezone
from importlib.metadata import version as dist_version
from pathlib import Path

import swisseph as swe

from horoscope import chart

SEED = 20261020
COUNT = 300
START = datetime(1800, 1, 1, tzinfo=timezone.utc)
END = datetime(2100, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
OUT = Path(__file__).resolve().parents[2] / "fixtures" / "v2" / "chart.json"


def raw_positions(jd: float, true_node: bool) -> dict:
    out = {}
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    for name, pid in chart.SWE_IDS.items():
        xx, flag = swe.calc_ut(jd, pid, chart.FLAGS)
        if not flag & swe.FLG_MOSEPH:
            raise SystemExit(f"MOSHIER_NOT_USED: {name} at jd {jd}: retflag {flag}")
        out[name] = {"lon": chart.norm(xx[0]), "speed": xx[3]}
    xx, flag = swe.calc_ut(jd, swe.TRUE_NODE if true_node else swe.MEAN_NODE, chart.FLAGS)
    if not flag & swe.FLG_MOSEPH:
        raise SystemExit(f"MOSHIER_NOT_USED: node at jd {jd}: retflag {flag}")
    out["Rahu"] = {"lon": chart.norm(xx[0]), "speed": xx[3]}
    out["Ketu"] = {"lon": chart.norm(xx[0] + 180), "speed": xx[3]}
    return out


def exact_balance(moon_lon: float) -> dict:
    """chart.vimshottari()'s balance formula, unrounded (the function itself only returns round(..., 4))."""
    idx, _ = chart.nakshatra(moon_lon)
    first = chart.nakshatra_lord(idx)
    elapsed = min(max((chart.norm(moon_lon) - idx * chart.NAK_SPAN) / chart.NAK_SPAN, 0.0), 1.0)
    return {"lord": first, "years": chart.DASHA_YEARS[first] * (1 - elapsed), "elapsedFraction": elapsed}


def case(rng: random.Random, i: int) -> dict:
    span = (END - START).total_seconds()
    utc = START + timedelta(microseconds=round(rng.uniform(0, span) * 1e6))
    lat = rng.uniform(-60.0, 60.0)
    lon = rng.uniform(-180.0, 180.0)
    true_node = i % 4 == 3
    naive = utc.replace(tzinfo=None)
    c = chart.compute_chart(naive, utc, lat, lon, true_node=true_node, today=naive.date())
    jd = c.jd_ut
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    _, ascmc = swe.houses_ex(jd, lat, lon, b"W", swe.FLG_SIDEREAL)
    raw = raw_positions(jd, true_node)
    planets = {}
    for p in c.planets:
        planets[p.name] = {
            **raw[p.name],
            "sign": p.sign_index,
            "nakshatra": p.nakshatra_index,
            "pada": p.pada,
            "nakshatraLord": p.nakshatra_lord,
            "dignity": p.dignity,
            "combust": p.combust,
            "retro": p.retrograde,
            "house": p.house,
            "navamsa": chart.SIGNS.index(p.navamsa),
        }
    moon_rounded = next(p.longitude for p in c.planets if p.name == "Moon")
    lagna = c.lagna
    return {
        "utc": utc.isoformat().replace("+00:00", "Z"),
        "jdUt": jd,
        "lat": lat,
        "lon": lon,
        "node": c.node_type,
        "ayanamsa": chart.ayanamsa(jd),
        "lagna": {
            "lon": chart.norm(ascmc[0]),
            "sign": lagna["sign_index"],
            "nakshatra": chart.NAKSHATRAS.index(lagna["nakshatra"]),
            "pada": lagna["pada"],
            "navamsa": chart.SIGNS.index(lagna["navamsa"]),
        },
        "planets": planets,
        "dasha": {
            "moonLonUsed": moon_rounded,
            "balance": c.dasha_balance,
            "balanceExact": exact_balance(moon_rounded),
            "mahadashas": [
                {
                    "lord": m.lord,
                    "start": m.start,
                    "end": m.end,
                    "antardashas": [[a.lord, a.start, a.end] for a in m.antardashas],
                }
                for m in c.mahadashas
            ],
        },
    }


def main() -> None:
    rng = random.Random(SEED)
    cases = [case(rng, i) for i in range(COUNT)]
    data = {
        "contract": "V2 implementation fidelity (not correctness)",
        "generator": "tools/fixtures/gen_chart_fixtures.py",
        "generated": date.today().isoformat(),
        "seed": SEED,
        "seVersion": swe.version,
        "pyswissephVersion": dist_version("pyswisseph"),
        "ayanamsaMode": swe.SIDM_LAHIRI,
        "calcFlags": chart.FLAGS,
        "cases": cases,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {len(cases)} cases to {OUT} (SE {swe.version}, pyswisseph {data['pyswissephVersion']})")


if __name__ == "__main__":
    main()
