"""Generate fixtures/v2/match.json: V2 implementation-fidelity fixtures for packages/engine matching.

The oracle is the frozen Python engine (reference/python/horoscope/match.py and chart.py). These
fixtures check that the TypeScript port reproduces it; they are NOT correctness evidence.

Run from the repo root:
    uv run --project reference/python python tools/fixtures/gen_match_fixtures.py

Contents:
- points: one Moon longitude at the middle of each of the 108 padas (so every nakshatra and every
  nakshatra/sign combination appears), plus Vashya half-sign cases in Sagittarius and Capricorn
  (14, 15 and 16 degrees, and 15 - 1e-9). For each point: sign, degree in sign, nakshatra and
  pada from chart.py, and the Python vashya/varna/yoni/gana/nadi indices.
- scores: guna_milan(groom=points[i], bride=points[j]) for every ordered pair (i, j), as the
  eight koota scores in match.py order, plus the total and the nadi/bhakoot dosha flags. This is
  exhaustive over all 27 x 27 nakshatra pairs (and all 108 x 108 pada pairs).
- mangal: chart.compute_chart() mangal_dosha (house and flag from lagna, Moon and Venus) at
  seeded random instants (local == UTC), 1800-2100, latitude +-60.
"""

from __future__ import annotations

import json
import random
from datetime import date, datetime, timedelta, timezone
from importlib.metadata import version as dist_version
from pathlib import Path

import swisseph as swe

from horoscope import chart, match

SEED = 20261021
MANGAL_COUNT = 200
START = datetime(1800, 1, 1, tzinfo=timezone.utc)
END = datetime(2100, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
OUT = Path(__file__).resolve().parents[2] / "fixtures" / "v2" / "match.json"

KOOTAS = ["Varna", "Vashya", "Tara", "Yoni", "Graha Maitri", "Gana", "Bhakoot", "Nadi"]


def points() -> list[dict]:
    lons = [(p + 0.5) * 10 / 3 for p in range(108)]
    for sign in (8, 9):
        lons += [sign * 30 + d for d in (14.0, 15.0 - 1e-9, 15.0, 16.0)]
    out = []
    for lon in lons:
        s = chart.sign_index(lon)
        deg = lon - s * 30
        nak, pada = chart.nakshatra(lon)
        out.append({
            "lon": lon, "sign": s, "deg": deg, "nak": nak, "pada": pada,
            "varna": match.varna(s), "vashya": match.vashya(s, deg), "yoni": match.NAK_YONI[nak],
            "gana": match.NAK_GANA[nak], "nadi": match.nadi(nak),
        })
    return out


def mangal_case(rng: random.Random) -> dict:
    span = (END - START).total_seconds()
    utc = START + timedelta(microseconds=round(rng.uniform(0, span) * 1e6))
    lat = rng.uniform(-60.0, 60.0)
    lon = rng.uniform(-180.0, 180.0)
    naive = utc.replace(tzinfo=None)
    c = chart.compute_chart(naive, utc, lat, lon, today=naive.date())
    return {
        "jdUt": c.jd_ut, "lat": lat, "lon": lon,
        "mangal": {k: {"house": v["house"], "dosha": v["dosha"]} for k, v in c.mangal_dosha.items()},
    }


def main() -> None:
    pts = points()
    scores = []
    for g in pts:
        for b in pts:
            r = match.guna_milan({"nak": g["nak"], "sign": g["sign"], "deg": g["deg"]},
                                 {"nak": b["nak"], "sign": b["sign"], "deg": b["deg"]})
            by = {k["koota"]: k["score"] for k in r["kootas"]}
            assert [k["koota"] for k in r["kootas"]] == KOOTAS
            scores.append([by[k] for k in KOOTAS] + [r["total"], r["nadi_dosha"], r["bhakoot_dosha"]])
    rng = random.Random(SEED)
    mangal = [mangal_case(rng) for _ in range(MANGAL_COUNT)]
    data = {
        "contract": "V2 implementation fidelity (not correctness)",
        "generator": "tools/fixtures/gen_match_fixtures.py",
        "generated": date.today().isoformat(),
        "seed": SEED,
        "seVersion": swe.version,
        "pyswissephVersion": dist_version("pyswisseph"),
        "kootas": KOOTAS,
        "scoreRow": KOOTAS + ["total", "nadiDosha", "bhakootDosha"],
        "points": pts,
        "scores": scores,
        "mangal": mangal,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {len(pts)} points, {len(scores)} pairs, {len(mangal)} mangal cases to {OUT} "
          f"(SE {swe.version}, pyswisseph {data['pyswissephVersion']})")


if __name__ == "__main__":
    main()
