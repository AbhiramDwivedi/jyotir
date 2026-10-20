#!/usr/bin/env python3
"""Builds packages/places/data/ from pinned GeoNames dumps (cities1000, CC BY 4.0).

    uv run --no-project python tools/places/build.py fetch     # download into tools/places/cache/
    uv run --no-project python tools/places/build.py build     # cache -> packages/places/data/
    uv run --no-project python tools/places/build.py build --repin   # accept new source hashes

GeoNames re-publishes these files daily, so the build never downloads: it reads
the git-ignored cache and refuses to run when a cached file's sha256 differs from
the one pinned in packages/places/data/SOURCE.json (unless --repin). The committed
output in packages/places/data/ is what the app uses.

Output (see packages/places/src/index.ts for the readers):
  manifest.json   version, tz[], countries{}, search shards [[firstKey, file]], grid files
  s/NNNN.json     search shards: rows sorted by normalised key, ranges contiguous
  g/NNNN.json     nearest-place grid cells (1 degree), {cellId: [row,...]}
"""

import argparse
import datetime
import gzip
import hashlib
import io
import json
import sys
import unicodedata
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
CACHE = HERE / "cache"
OUT = REPO / "packages/places/data"
BASE = "https://download.geonames.org/export/dump/"
FILES = ["cities1000.zip", "admin1CodesASCII.txt", "countryInfo.txt", "alternateNamesV2.zip"]

SHARD_GZ_MAX = 36 * 1024  # hard budget is 40 KB; leave headroom
SHARD_RAW_START = 160 * 1024
MAX_ALTS_PER_LANG = 2
GRID_DEG = 1

# (ascii name, country, [alternate names]) - historical and colloquial names the
# GeoNames alternate-name table does not reliably carry for these places. The
# target is matched by ascii name (primary or any listed alt) + country, so both
# directions of a rename work whichever name GeoNames currently holds as primary.
CURATED = [
    ("Mumbai", "IN", ["Bombay"]),
    ("Kolkata", "IN", ["Calcutta"]),
    ("Chennai", "IN", ["Madras"]),
    ("Varanasi", "IN", ["Banaras", "Benares", "Kashi"]),
    ("Pune", "IN", ["Poona"]),
    ("Prayagraj", "IN", ["Allahabad"]),
    ("Gurgaon", "IN", ["Gurugram"]),
    ("Bengaluru", "IN", ["Bangalore"]),
    ("Thiruvananthapuram", "IN", ["Trivandrum"]),
    ("Kochi", "IN", ["Cochin"]),
    ("Vadodara", "IN", ["Baroda"]),
    ("Mysuru", "IN", ["Mysore"]),
    ("Puducherry", "IN", ["Pondicherry"]),
    ("Shimla", "IN", ["Simla"]),
    ("Kanpur", "IN", ["Cawnpore"]),
    ("Kozhikode", "IN", ["Calicut"]),
    ("Tiruchirappalli", "IN", ["Trichinopoly", "Trichy"]),
    ("Visakhapatnam", "IN", ["Vizag", "Vizagapatam"]),
    ("Yangon", "MM", ["Rangoon"]),
    ("Dhaka", "BD", ["Dacca"]),
    ("Kathmandu", "NP", ["Katmandu"]),
    ("Ho Chi Minh City", "VN", ["Saigon"]),
    ("Istanbul", "TR", ["Constantinople"]),
    ("Beijing", "CN", ["Peking"]),
]

FOLD = {"ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "đ": "d", "ł": "l", "ı": "i", "þ": "th", "ð": "d"}


def normalize(s: str) -> str:
    """Lower-case, strip diacritics, ascii-fold, collapse spaces. Devanagari kept as-is.

    Must stay identical to normalizeQuery() in packages/places/src/index.ts.
    """
    out = []
    for ch in s:
        if "ऀ" <= ch <= "ॿ":
            out.append(ch)
            continue
        for c in unicodedata.normalize("NFD", ch):
            if unicodedata.category(c)[0] == "M":
                continue
            c = c.lower()
            c = FOLD.get(c, c)
            for d in c:
                if d in "'’ʼ`":
                    continue
                out.append(d if unicodedata.category(d)[0] in "LN" else " ")
    return " ".join("".join(out).split())


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for blk in iter(lambda: f.read(1 << 20), b""):
            h.update(blk)
    return h.hexdigest()


def today() -> str:
    return datetime.date.today().isoformat()


def fetch(force: bool) -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    meta_path = CACHE / "fetch.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    for name in FILES:
        dest = CACHE / name
        if dest.exists() and not force:
            print(f"cached {name}")
        else:
            print(f"downloading {name} ...", flush=True)
            req = urllib.request.Request(BASE + name, headers={"User-Agent": "jyotir-build"})
            with urllib.request.urlopen(req) as r, open(dest, "wb") as f:
                lm = r.headers.get("Last-Modified")
                while blk := r.read(1 << 20):
                    f.write(blk)
            meta[name] = {"downloaded": today(), "lastModified": lm}
        if name not in meta:
            meta[name] = {"downloaded": today(), "lastModified": None}
        meta[name]["sha256"] = sha256(dest)
    meta_path.write_text(json.dumps(meta, indent=1))


def check_pins(repin: bool) -> dict:
    src_path = OUT / "SOURCE.json"
    meta_path = CACHE / "fetch.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    old = json.loads(src_path.read_text()) if src_path.exists() else None
    files = {}
    for name in FILES:
        p = CACHE / name
        if not p.exists():
            sys.exit(f"missing cache file {p}; run `build.py fetch`")
        h = sha256(p)
        if old and not repin:
            want = old["files"].get(name, {}).get("sha256")
            if want != h:
                sys.exit(f"{name}: cache sha256 {h} != pinned {want}; use --repin to accept")
            files[name] = old["files"][name]
        else:
            m = meta.get(name, {})
            files[name] = {
                "url": BASE + name,
                "sha256": h,
                "bytes": p.stat().st_size,
                "downloaded": m.get("downloaded") or datetime.date.fromtimestamp(p.stat().st_mtime).isoformat(),
                "lastModified": m.get("lastModified"),
            }
    return files


def read_zip_text(path: Path, member: str):
    zf = zipfile.ZipFile(path)
    return io.TextIOWrapper(zf.open(member), encoding="utf-8", newline="\n")


def is_deva(s: str) -> bool:
    return any("ऀ" <= c <= "ॿ" for c in s)


def build(repin: bool) -> None:
    files = check_pins(repin)

    # countries and admin1
    countries = {}
    for line in (CACHE / "countryInfo.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        f = line.split("\t")
        countries[f[0]] = f[4]
    admin1 = {}
    for line in (CACHE / "admin1CodesASCII.txt").read_text(encoding="utf-8").splitlines():
        f = line.split("\t")
        if len(f) >= 2:
            admin1[f[0]] = f[1]

    # places
    places = {}  # id -> dict
    with read_zip_text(CACHE / "cities1000.zip", "cities1000.txt") as fh:
        for line in fh:
            f = line.rstrip("\n").split("\t")
            if len(f) < 19 or not f[17]:
                continue
            cc = f[8]
            places[int(f[0])] = {
                "id": int(f[0]),
                "name": f[1],
                "ascii": f[2],
                "admin1": admin1.get(f"{cc}.{f[10]}", ""),
                "cc": cc,
                "lat": round(float(f[4]), 5),
                "lon": round(float(f[5]), 5),
                "tz": f[17],
                "pop": int(f[14] or 0),
                "alts": [],
            }
    print(f"{len(places)} places")
    missing_cc = {p["cc"] for p in places.values()} - set(countries)
    if missing_cc:
        sys.exit(f"countries missing from countryInfo: {sorted(missing_cc)}")

    # alternate names: en + hi (Devanagari) + historic, small set per place
    cand = {}  # id -> {"hi": [(pref, name)], "en": [...]}
    with read_zip_text(CACHE / "alternateNamesV2.zip", "alternateNamesV2.txt") as fh:
        for line in fh:
            f = line.rstrip("\n").split("\t")
            if len(f) < 8:
                continue
            try:
                gid = int(f[1])
            except ValueError:
                continue
            p = places.get(gid)
            if p is None:
                continue
            lang, name = f[2], f[3]
            if not name or len(name) > 40 or any(ch.isdigit() for ch in name):
                continue
            pref, colloquial, historic = f[4] == "1", f[6] == "1", f[7] == "1"
            if lang == "hi" and is_deva(name):
                bucket = "hi"
            elif lang in ("en", "") and not is_deva(name) and (lang == "en" or historic):
                bucket = "en"
            elif lang == "hi" and historic:
                bucket = "en"
            else:
                continue
            rank = (0 if pref else 1, 0 if historic else 1, 0 if colloquial else 1)
            cand.setdefault(gid, {"hi": [], "en": []})[bucket].append((rank, name))
    for gid, c in cand.items():
        p = places[gid]
        seen = {normalize(p["name"]), normalize(p["ascii"])}
        for bucket in ("hi", "en"):
            n = 0
            for _, name in sorted(c[bucket]):
                k = normalize(name)
                if k and k not in seen and n < MAX_ALTS_PER_LANG:
                    seen.add(k)
                    p["alts"].append(name)
                    n += 1

    # curated historical names
    by_key = {}
    for p in places.values():
        by_key.setdefault((normalize(p["ascii"]), p["cc"]), []).append(p)
        for a in p["alts"]:
            by_key.setdefault((normalize(a), p["cc"]), []).append(p)
    for target, cc, alts in CURATED:
        cands = by_key.get((normalize(target), cc)) or next(
            (by_key[(normalize(a), cc)] for a in alts if (normalize(a), cc) in by_key), None
        )
        if not cands:
            print(f"WARN curated place not found: {target} {cc}")
            continue
        p = max(cands, key=lambda q: q["pop"])
        have = {normalize(p["name"]), normalize(p["ascii"])} | {normalize(a) for a in p["alts"]}
        for a in [target] + alts:
            if normalize(a) not in have:
                have.add(normalize(a))
                p["alts"].append(a)

    # tz table
    tzs = sorted({p["tz"] for p in places.values()})
    tzi = {t: i for i, t in enumerate(tzs)}
    ccs = sorted({p["cc"] for p in places.values()})

    # search rows
    rows = []
    for p in places.values():
        asc = p["ascii"] if normalize(p["ascii"]) != normalize(p["name"]) else ""
        keys = {normalize(p["name"]), normalize(p["ascii"])}
        keys |= {normalize(a) for a in p["alts"]}
        for k in sorted(k for k in keys if k):
            rows.append([k, p["id"], p["name"], asc, p["admin1"], p["cc"], p["lat"], p["lon"], tzi[p["tz"]], p["pop"]])
    rows.sort(key=lambda r: (r[0], -r[9], r[1]))
    print(f"{len(rows)} search rows")

    # reset output
    for sub in ("s", "g"):
        d = OUT / sub
        d.mkdir(parents=True, exist_ok=True)
        for old in d.glob("*.json"):
            old.unlink()

    def dumps(obj) -> bytes:
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

    def gz(b: bytes) -> int:
        return len(gzip.compress(b, 9, mtime=0))

    # balanced shards over the sorted key space: greedy raw-size chunks, split further while gz is too big
    def chunks(lo, hi, raw_limit):
        out, start, size = [], lo, 0
        for i in range(lo, hi):
            n = len(dumps(rows[i])) + 1
            if size + n > raw_limit and i > start and rows[i][0] != rows[i - 1][0]:
                out.append((start, i))
                start, size = i, 0
            size += n
        if hi > start:
            out.append((start, hi))
        return out

    def fit(lo, hi):
        if hi - lo > 1 and gz(dumps(rows[lo:hi])) > SHARD_GZ_MAX:
            mid = (lo + hi) // 2
            m2 = mid  # never cut inside a run of equal keys (the client relies on it)
            while m2 < hi and rows[m2][0] == rows[m2 - 1][0]:
                m2 += 1
            while m2 == hi and mid > lo and rows[mid][0] == rows[mid - 1][0]:
                mid -= 1
            mid = m2 if m2 < hi else mid
            if mid <= lo or mid >= hi:
                return [(lo, hi)]
            return fit(lo, mid) + fit(mid, hi)
        return [(lo, hi)]

    ranges = []
    for a, b in chunks(0, len(rows), SHARD_RAW_START):
        ranges += fit(a, b)
    # boundary key: shortest prefix of the first key of a shard that sorts after the previous shard's last key
    shard_list = []
    sizes = {"raw": 0, "gz": 0, "maxgz": 0}
    for n, (a, b) in enumerate(ranges):
        if n == 0:
            first = ""
        else:
            cur, prev = rows[a][0], rows[a - 1][0]
            first = next(cur[:j] for j in range(1, len(cur) + 1) if cur[:j] > prev)
            if cur[: len(first)] != first:
                raise AssertionError
        fn = f"s/{n:04d}.json"
        data = dumps(rows[a:b])
        (OUT / fn).write_bytes(data)
        g = gz(data)
        sizes["raw"] += len(data)
        sizes["gz"] += g
        sizes["maxgz"] = max(sizes["maxgz"], g)
        shard_list.append([first, fn])
    # check boundaries really partition the key space
    for n in range(1, len(ranges)):
        a = ranges[n][0]
        assert rows[a - 1][0] < shard_list[n][0] <= rows[a][0], n

    # nearest grid: 1 degree cells, contiguous cell-id ranges per file
    cells = {}
    for p in places.values():
        cid = (int(p["lat"] // GRID_DEG) + 90) * 360 + (int(p["lon"] // GRID_DEG) + 180)
        cells.setdefault(cid, []).append(
            [p["id"], p["name"], p["admin1"], p["cc"], p["lat"], p["lon"], tzi[p["tz"]]]
        )
    for v in cells.values():
        v.sort(key=lambda r: r[0])
    cids = sorted(cells)
    gfiles, cur, cur_ids = [], {}, []

    def flush():
        if not cur_ids:
            return
        fn = f"g/{len(gfiles):04d}.json"
        data = dumps({str(c): cur[c] for c in cur_ids})
        (OUT / fn).write_bytes(data)
        g = gz(data)
        sizes["raw"] += len(data)
        sizes["gz"] += g
        sizes["maxgz"] = max(sizes["maxgz"], g)
        gfiles.append([cur_ids[0], fn, g])

    for c in cids:
        trial = {**{k: cur[k] for k in cur_ids}, c: cells[c]}
        if cur_ids and gz(dumps({str(k): v for k, v in trial.items()})) > SHARD_GZ_MAX:
            flush()
            cur, cur_ids = {}, []
        cur[c] = cells[c]
        cur_ids.append(c)
    flush()
    grid_files = [[g[0], g[1]] for g in gfiles]

    manifest = {
        "format": 1,
        "tz": tzs,
        "countries": {c: countries[c] for c in ccs},
        "search": shard_list,
        "grid": {"deg": GRID_DEG, "files": grid_files},
    }
    mbytes = dumps(manifest)
    (OUT / "manifest.json").write_bytes(mbytes)
    source = {
        "dataset": "GeoNames cities1000 (places with population > 1000 or seats of admin divisions)",
        "license": "CC BY 4.0",
        "files": files,
        "built": today(),
        "counts": {"places": len(places), "searchRows": len(rows), "searchShards": len(ranges), "gridCells": len(cids), "gridFiles": len(gfiles)},
    }
    (OUT / "SOURCE.json").write_text(json.dumps(source, indent=1) + "\n", encoding="utf-8")
    print(
        f"manifest {len(mbytes)} B raw / {gz(mbytes)} B gz; data raw {sizes['raw']} gz {sizes['gz']}; "
        f"largest file gz {sizes['maxgz']}; search shards {len(ranges)}, grid files {len(gfiles)}"
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["fetch", "build"])
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--repin", action="store_true")
    a = ap.parse_args()
    if a.cmd == "fetch":
        fetch(a.force)
    else:
        build(a.repin)


if __name__ == "__main__":
    main()
