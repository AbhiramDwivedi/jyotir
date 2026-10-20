"""Compile per-zone transition tables from a pinned IANA tzdata release.

Called by tools/tzdata/build.mjs; not meant to be run by hand.

    python -I extract.py WHEEL SRC_DIR OUT_DIR VERSION TARBALL_SHA256 WHEEL_SHA256

Inputs:
  WHEEL    the PyPI `tzdata` wheel whose IANA_VERSION equals VERSION. It holds
           the TZif files compiled by the reference `zic` from that release.
  SRC_DIR  the extracted IANA tzdata tarball of the same VERSION: the source of
           zone names (Zone lines) and aliases (Link lines), exactly as
           `make` without backzone (PACKRATDATA) would build them.

For each canonical zone the TZif v2+ 64-bit block is parsed, transitions before
1800-01-01Z are folded into the initial type, transitions after the last
explicit one are generated from the POSIX TZ footer up to 2101-01-01Z, and the
result is checked against Python's zoneinfo (an independent reader of the same
TZif bytes) at every transition and at random instants. Any mismatch aborts.
"""

from __future__ import annotations

import io
import json
import random
import re
import struct
import sys
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

RANGE_START = -5364662400  # 1800-01-01T00:00:00Z
RANGE_END = 4133980800  # 2101-01-01T00:00:00Z (exclusive)
SOURCE_FILES = [
    "africa", "antarctica", "asia", "australasia", "europe",
    "northamerica", "southamerica", "etcetera", "backward",
]
EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)


def parse_sources(src: Path) -> tuple[list[str], dict[str, str]]:
    zones: list[str] = []
    links: dict[str, str] = {}
    for f in SOURCE_FILES:
        for line in (src / f).read_text(encoding="utf-8").splitlines():
            line = line.split("#", 1)[0]
            parts = line.split()
            if not parts:
                continue
            if parts[0] == "Zone":
                zones.append(parts[1])
            elif parts[0] == "Link":
                links[parts[2]] = parts[1]
    # resolve link chains (none expected, but be safe)
    for name in list(links):
        target = links[name]
        while target in links:
            target = links[target]
        links[name] = target
    zset = set(zones)
    bad = [n for n, t in links.items() if t not in zset]
    if bad:
        raise SystemExit(f"links to unknown zones: {bad[:5]}")
    return sorted(zones), dict(sorted(links.items()))


# ------------------------------------------------------------------ TZif

def parse_tzif(data: bytes):
    if data[:4] != b"TZif":
        raise ValueError("not TZif")
    version = data[4]

    def header(off):
        return struct.unpack(">6l", data[off + 20 : off + 44])

    isutcnt, isstdcnt, leapcnt, timecnt, typecnt, charcnt = header(0)
    if version == 0:
        raise ValueError("TZif v1 only")
    # skip v1 block
    v1len = timecnt * 5 + typecnt * 6 + charcnt + leapcnt * 8 + isstdcnt + isutcnt
    off = 44 + v1len
    if data[off : off + 4] != b"TZif":
        raise ValueError("missing v2 header")
    isutcnt, isstdcnt, leapcnt, timecnt, typecnt, charcnt = header(off)
    p = off + 44
    trans = list(struct.unpack(f">{timecnt}q", data[p : p + 8 * timecnt]))
    p += 8 * timecnt
    idx = list(data[p : p + timecnt])
    p += timecnt
    types = []
    for _ in range(typecnt):
        utoff, isdst, desig = struct.unpack(">lBB", data[p : p + 6])
        types.append((utoff, isdst, desig))
        p += 6
    chars = data[p : p + charcnt]
    p += charcnt
    if leapcnt:
        raise ValueError("leap-second TZif not supported")
    p += isstdcnt + isutcnt
    footer = data[p:].decode("ascii")
    if not (footer.startswith("\n") and footer.endswith("\n")):
        raise ValueError(f"bad footer {footer!r}")
    footer = footer.strip("\n")

    def abbr(i):
        end = chars.index(b"\0", i)
        return chars[i:end].decode("ascii")

    ttypes = [(u, d, abbr(c)) for (u, d, c) in types]
    return trans, idx, ttypes, footer


# ------------------------------------------------------------------ POSIX TZ footer

_NAME = r"(?:<[^>]+>|[A-Za-z]{3,})"
_OFF = r"[+-]?\d{1,3}(?::\d{1,2}(?::\d{1,2})?)?"
_RULE = r"(?:J\d{1,3}|\d{1,3}|M\d{1,2}\.\d\.\d)(?:/" + _OFF + r")?"
_TZ = re.compile(
    rf"^(?P<std>{_NAME})(?P<stdoff>{_OFF})"
    rf"(?:(?P<dst>{_NAME})(?P<dstoff>{_OFF})?(?:,(?P<start>{_RULE}),(?P<end>{_RULE}))?)?$"
)


def hms(s: str) -> int:
    sign = -1 if s.startswith("-") else 1
    s = s.lstrip("+-")
    parts = [int(x) for x in s.split(":")] + [0, 0]
    return sign * (parts[0] * 3600 + parts[1] * 60 + parts[2])


def strip_name(n: str) -> str:
    return n[1:-1] if n.startswith("<") else n


def days_from_civil(y: int, m: int, d: int) -> int:
    y -= m <= 2
    era = (y if y >= 0 else y - 399) // 400
    yoe = y - era * 400
    doy = (153 * (m + (-3 if m > 2 else 9)) + 2) // 5 + d - 1
    doe = yoe * 365 + yoe // 4 - yoe // 100 + doy
    return era * 146097 + doe - 719468


def is_leap(y: int) -> bool:
    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)


def rule_local_seconds(rule: str, year: int) -> int:
    """Local wall-clock seconds since 1970 (as if UTC) at which the rule fires in `year`."""
    if "/" in rule:
        date, t = rule.split("/", 1)
        secs = hms(t)
    else:
        date, secs = rule, 7200
    if date.startswith("J"):
        n = int(date[1:])  # 1..365, Feb 29 never counted
        day = n - 1
        if is_leap(year) and n >= 60:
            day += 1
        days = days_from_civil(year, 1, 1) + day
    elif date.startswith("M"):
        m, w, d = (int(x) for x in date[1:].split("."))
        first = days_from_civil(year, m, 1)
        wd_first = (first + 4) % 7  # 1970-01-01 was a Thursday (4)
        day = first + (d - wd_first) % 7 + (w - 1) * 7
        mdays = [31, 29 if is_leap(year) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
        while day >= first + mdays:
            day -= 7
        days = day
    else:
        days = days_from_civil(year, 1, 1) + int(date)
    return days * 86400 + secs


def footer_transitions(footer: str, after: int, until: int):
    """(utc, (utoff, isdst, abbr)) generated from the footer, strictly after `after`."""
    if not footer:
        return [], None
    m = _TZ.match(footer)
    if not m:
        raise ValueError(f"unparsed TZ footer {footer!r}")
    std_off = -hms(m["stdoff"])
    std = (std_off, 0, strip_name(m["std"]))
    if not m["dst"]:
        return [], std
    dst_off = -hms(m["dstoff"]) if m["dstoff"] else std_off + 3600
    dst = (dst_off, 1, strip_name(m["dst"]))
    if not m["start"]:
        raise ValueError(f"DST footer without rules {footer!r}")
    out = []
    y0 = (EPOCH + timedelta(seconds=max(after, RANGE_START))).year - 1
    y1 = (EPOCH + timedelta(seconds=until)).year + 1
    for y in range(y0, y1 + 1):
        start = rule_local_seconds(m["start"], y) - std_off  # DST starts on standard wall time
        end = rule_local_seconds(m["end"], y) - dst_off  # DST ends on daylight wall time
        out.append((start, dst))
        out.append((end, std))
    out.sort(key=lambda e: e[0])
    return [e for e in out if after < e[0] < until], std


# ------------------------------------------------------------------ compile one zone

def compile_zone(name: str, data: bytes):
    trans, idx, ttypes, footer = parse_tzif(data)
    events = [(t, ttypes[i]) for t, i in zip(trans, idx)]
    initial = ttypes[0]
    kept = []
    for t, ty in events:
        if t <= RANGE_START:
            initial = ty
        elif t < RANGE_END:
            kept.append((t, ty))
    last = trans[-1] if trans else RANGE_START - 1
    gen, _ = footer_transitions(footer, last, RANGE_END)
    kept.extend(gen)
    # drop transitions that change nothing
    cur = initial
    compact = []
    for t, ty in kept:
        if ty != cur:
            compact.append((t, ty))
            cur = ty
    types: list[tuple[int, int, str]] = []
    def tindex(ty):
        if ty not in types:
            types.append(ty)
        return types.index(ty)
    init_i = tindex(initial)
    tt = [t for t, _ in compact]
    ti = [tindex(ty) for _, ty in compact]
    return {
        "name": name,
        "types": [[u, d, a] for (u, d, a) in types],
        "initial": init_i,
        "t": tt,
        "i": ti,
    }


def offset_at(table, t: int) -> tuple[int, str]:
    lo, hi = 0, len(table["t"])
    while lo < hi:
        mid = (lo + hi) // 2
        if table["t"][mid] <= t:
            lo = mid + 1
        else:
            hi = mid
    ty = table["types"][table["initial"] if lo == 0 else table["i"][lo - 1]]
    return ty[0], ty[2]


def verify(table, data: bytes, rng: random.Random) -> int:
    zi = ZoneInfo.from_file(io.BytesIO(data), key=table["name"])
    probes = []
    for t in table["t"]:
        probes += [t - 1, t]
    probes += [rng.randrange(RANGE_START, RANGE_END) for _ in range(300)]
    probes += [RANGE_START, RANGE_END - 1]
    for t in probes:
        dt = (EPOCH + timedelta(seconds=t)).astimezone(zi)
        want = (int(dt.utcoffset().total_seconds()), dt.tzname())
        got = offset_at(table, t)
        if got != want:
            raise SystemExit(f"{table['name']}: at {t} table {got} != zoneinfo {want}")
    return len(probes)


def main() -> None:
    wheel, src, out, version, tar_sha, whl_sha = sys.argv[1:7]
    src_p, out_p = Path(src), Path(out)
    if (src_p / "version").read_text().strip() != version:
        raise SystemExit("tarball version mismatch")
    zones, links = parse_sources(src_p)
    zf = zipfile.ZipFile(wheel)
    init = zf.read("tzdata/__init__.py").decode()
    m = re.search(r'IANA_VERSION = "([^"]+)"', init)
    if not m or m.group(1) != version:
        raise SystemExit(f"wheel IANA_VERSION {m and m.group(1)} != {version}")
    pypi = re.search(r'__version__ = "([^"]+)"', init).group(1)
    wheel_names = {n[len("tzdata/zoneinfo/"):] for n in zf.namelist()
                   if n.startswith("tzdata/zoneinfo/") and not n.endswith(("/", ".py"))
                   and "__init__" not in n}
    missing = [z for z in zones + list(links) if z not in wheel_names]
    if missing:
        raise SystemExit(f"names missing from wheel: {missing[:10]}")
    zdir = out_p / "zones"
    aliases: dict[str, list[str]] = {}
    for a, t in links.items():
        aliases.setdefault(t, []).append(a)
    rng = random.Random(20261019)
    probes = 0
    for z in zones:
        data = zf.read(f"tzdata/zoneinfo/{z}")
        table = compile_zone(z, data)
        probes += verify(table, data, rng)
        table = {"version": version, **table, "aliases": sorted(aliases.get(z, []))}
        path = zdir / f"{z}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(table, separators=(",", ":")) + "\n", encoding="utf-8",
                        newline="\n")
    index = {
        "version": version,
        "source": {
            "tarball": f"https://data.iana.org/time-zones/releases/tzdata{version}.tar.gz",
            "tarballSha256": tar_sha,
            "compiledBy": f"PyPI tzdata {pypi} (zic output for IANA {version})",
            "wheelSha256": whl_sha,
        },
        "rangeUtc": [RANGE_START, RANGE_END],
        "zones": zones,
        "links": links,
    }
    (out_p / "index.json").write_text(json.dumps(index, separators=(",", ":")) + "\n",
                                      encoding="utf-8", newline="\n")
    print(f"tzdata {version}: {len(zones)} zones, {len(links)} links, "
          f"{probes} zoneinfo probes all equal", file=sys.stderr)


if __name__ == "__main__":
    main()
