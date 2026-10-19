"""Sidereal (Lahiri) birth-chart computation with whole-sign houses."""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from datetime import date, datetime, timedelta

import swisseph as swe

FLAGS = swe.FLG_SIDEREAL | swe.FLG_SPEED | swe.FLG_MOSEPH

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
         "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
SIGN_ABBR = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"]
SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
              "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]

NAKSHATRAS = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
    "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
    "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
    "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
    "Uttara Bhadrapada", "Revati",
]
NAK_SPAN = 40.0 / 3.0     # 13 deg 20'
PADA_SPAN = 10.0 / 3.0    # 3 deg 20' (also one navamsa)

# Vimshottari: order of lords (Ashwini's lord first) and their years.
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7,
               "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}
YEAR_DAYS = 365.25

PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
PLANET_ABBR = {"Sun": "Su", "Moon": "Mo", "Mars": "Ma", "Mercury": "Me", "Jupiter": "Ju",
               "Venus": "Ve", "Saturn": "Sa", "Rahu": "Ra", "Ketu": "Ke"}
SWE_IDS = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
           "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN}

# Combustion orbs from the Sun: (direct, retrograde)
COMBUST_ORBS = {"Moon": (12, 12), "Mars": (17, 17), "Mercury": (14, 12),
                "Jupiter": (11, 11), "Venus": (10, 8), "Saturn": (15, 15)}

# Dignity (Parashara). Exaltation sign index; debilitation is the 7th from it.
EXALT = {"Sun": 0, "Moon": 1, "Mars": 9, "Mercury": 5, "Jupiter": 3, "Venus": 11, "Saturn": 6,
         # Nodes: contested. Convention used: Rahu exalted in Taurus, Ketu in Scorpio.
         "Rahu": 1, "Ketu": 7}
# Moolatrikona: sign index, degree range [start, end)
MOOLATRIKONA = {"Sun": (4, 0, 20), "Moon": (1, 3, 30), "Mars": (0, 0, 12),
                "Mercury": (5, 15, 20), "Jupiter": (8, 0, 10), "Venus": (6, 0, 15),
                "Saturn": (10, 0, 20)}
# Degree ranges within the exaltation sign that count as exalted when that sign is
# shared with moolatrikona / own sign (Moon in Taurus, Mercury in Virgo).
EXALT_RANGE = {"Moon": (0, 3), "Mercury": (0, 15)}

# Natural (naisargika) relationships, BPHS.
FRIENDS = {
    "Sun": {"Moon", "Mars", "Jupiter"},
    "Moon": {"Sun", "Mercury"},
    "Mars": {"Sun", "Moon", "Jupiter"},
    "Mercury": {"Sun", "Venus"},
    "Jupiter": {"Sun", "Moon", "Mars"},
    "Venus": {"Mercury", "Saturn"},
    "Saturn": {"Mercury", "Venus"},
}
ENEMIES = {
    "Sun": {"Venus", "Saturn"},
    "Moon": set(),
    "Mars": {"Mercury"},
    "Mercury": {"Moon"},
    "Jupiter": {"Mercury", "Venus"},
    "Venus": {"Sun", "Moon"},
    "Saturn": {"Sun", "Moon", "Mars"},
}

MANGAL_HOUSES = {1, 2, 4, 7, 8, 12}


def relationship(planet: str, other: str) -> str:
    """Natural relationship of `planet` towards `other`: friend / neutral / enemy."""
    if other in FRIENDS[planet]:
        return "friend"
    if other in ENEMIES[planet]:
        return "enemy"
    return "neutral"


def norm(deg: float) -> float:
    return deg % 360.0


def sign_index(lon: float) -> int:
    return int(norm(lon) // 30)


def dms(deg: float) -> str:
    """Degrees (0-30 typically) as D°M'S\"."""
    total = round(deg * 3600)
    d, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    return f"{d}°{m:02d}'{s:02d}\""


def nakshatra(lon: float) -> tuple[int, int]:
    """(nakshatra index 0-26, pada 1-4)."""
    lon = norm(lon)
    # Work in units of one pada (3deg20') via lon*3/10 so exact boundaries such as
    # 90.0 don't fall to the previous division through float error in 10/3.
    padas = min(int(lon * 3 // 10), 107)
    idx, pada = divmod(padas, 4)
    pada += 1
    return idx, pada


def nakshatra_lord(idx: int) -> str:
    return DASHA_ORDER[idx % 9]


def navamsa_sign(lon: float) -> int:
    """D9 sign index. Equivalent to the movable/fixed/dual starting-sign rule."""
    return int(norm(lon) * 3 // 10) % 12


def dignity(planet: str, lon: float) -> str:
    s = sign_index(lon)
    deg = norm(lon) - s * 30
    ex = EXALT[planet]
    if planet in ("Rahu", "Ketu"):
        if s == ex:
            return "exalted"
        if s == (ex + 6) % 12:
            return "debilitated"
        return "-"
    if s == ex:
        lo, hi = EXALT_RANGE.get(planet, (0, 30))
        if lo <= deg < hi:
            return "exalted"
    if s == (ex + 6) % 12:
        return "debilitated"
    mt_sign, mt_lo, mt_hi = MOOLATRIKONA[planet]
    if s == mt_sign and mt_lo <= deg < mt_hi:
        return "moolatrikona"
    lord = SIGN_LORDS[s]
    if lord == planet:
        return "own"
    return relationship(planet, lord)


@dataclass
class PlanetPosition:
    name: str
    longitude: float
    speed: float
    sign: str
    sign_index: int
    degree: float
    degree_dms: str
    nakshatra: str
    nakshatra_index: int
    pada: int
    nakshatra_lord: str
    retrograde: bool
    combust: bool
    dignity: str
    house: int
    navamsa: str


@dataclass
class Period:
    lord: str
    start: str      # ISO date (local birth calendar)
    end: str
    years: float    # length actually covered in the listed window


@dataclass
class Mahadasha(Period):
    antardashas: list[Period] = field(default_factory=list)


@dataclass
class Chart:
    jd_ut: float
    utc: str
    ayanamsa: float
    ayanamsa_dms: str
    node_type: str
    lagna: dict
    planets: list[PlanetPosition]
    dasha_balance: dict
    mahadashas: list[Mahadasha]
    current_dasha: dict
    mangal_dosha: dict

    def to_dict(self) -> dict:
        return asdict(self)


def julian_day_ut(utc: datetime) -> float:
    hour = utc.hour + utc.minute / 60 + (utc.second + utc.microsecond / 1e6) / 3600
    return swe.julday(utc.year, utc.month, utc.day, hour, swe.GREG_CAL)


def ayanamsa(jd_ut: float) -> float:
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    return swe.get_ayanamsa_ut(jd_ut)


def _years(n: float) -> timedelta:
    return timedelta(days=n * YEAR_DAYS)


def vimshottari(moon_lon: float, birth: datetime, today: date | None = None) -> dict:
    """Mahadashas (with antardashas) from birth to birth + 120 years."""
    idx, _ = nakshatra(moon_lon)
    first = nakshatra_lord(idx)
    elapsed_frac = min(max((norm(moon_lon) - idx * NAK_SPAN) / NAK_SPAN, 0.0), 1.0)
    balance_years = DASHA_YEARS[first] * (1 - elapsed_frac)
    window_end = birth + _years(120)

    start_i = DASHA_ORDER.index(first)
    t = birth - _years(DASHA_YEARS[first] * elapsed_frac)   # theoretical start of 1st dasha
    mahas: list[Mahadasha] = []
    k = 0
    while t < window_end:
        lord = DASHA_ORDER[(start_i + k) % 9]
        y = DASHA_YEARS[lord]
        m_start, m_end = t, t + _years(y)
        antars = []
        a_t = m_start
        li = DASHA_ORDER.index(lord)
        for j in range(9):
            sub = DASHA_ORDER[(li + j) % 9]
            a_end = a_t + _years(y * DASHA_YEARS[sub] / 120)
            lo, hi = max(a_t, birth), min(a_end, window_end)
            if hi > lo:
                antars.append(Period(sub, lo.date().isoformat(), hi.date().isoformat(),
                                     round((hi - lo).days / YEAR_DAYS, 3)))
            a_t = a_end
        lo, hi = max(m_start, birth), min(m_end, window_end)
        mahas.append(Mahadasha(lord, lo.date().isoformat(), hi.date().isoformat(),
                               round((hi - lo).days / YEAR_DAYS, 3), antars))
        t = m_end
        k += 1

    today_s = (today or date.today()).isoformat()
    current = {}
    for m in mahas:
        if m.start <= today_s < m.end:
            current = {"date": today_s, "mahadasha": m.lord, "maha_start": m.start,
                       "maha_end": m.end}
            for a in m.antardashas:
                if a.start <= today_s < a.end:
                    current.update(antardasha=a.lord, antar_start=a.start, antar_end=a.end)
    return {
        "balance": {"lord": first, "years": round(balance_years, 4),
                    "nakshatra": NAKSHATRAS[idx], "elapsed_fraction": round(elapsed_frac, 6)},
        "mahadashas": mahas,
        "current": current,
    }


def _house(sign: int, ref: int) -> int:
    return (sign - ref) % 12 + 1


def compute_chart(local_birth: datetime, utc_birth: datetime, lat: float, lon: float,
                  true_node: bool = False, today: date | None = None) -> Chart:
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    jd = julian_day_ut(utc_birth)
    aya = swe.get_ayanamsa_ut(jd)

    cusps, ascmc = swe.houses_ex(jd, lat, lon, b"W", swe.FLG_SIDEREAL)
    asc = norm(ascmc[0])
    asc_sign = sign_index(asc)
    a_nak, a_pada = nakshatra(asc)
    lagna = {
        "longitude": round(asc, 6), "sign": SIGNS[asc_sign], "sign_index": asc_sign,
        "degree": round(asc - asc_sign * 30, 6), "degree_dms": dms(asc - asc_sign * 30),
        "nakshatra": NAKSHATRAS[a_nak], "pada": a_pada,
        "nakshatra_lord": nakshatra_lord(a_nak), "navamsa": SIGNS[navamsa_sign(asc)],
    }

    raw: dict[str, tuple[float, float]] = {}
    for name, pid in SWE_IDS.items():
        xx, _ = swe.calc_ut(jd, pid, FLAGS)
        raw[name] = (norm(xx[0]), xx[3])
    xx, _ = swe.calc_ut(jd, swe.TRUE_NODE if true_node else swe.MEAN_NODE, FLAGS)
    raw["Rahu"] = (norm(xx[0]), xx[3])
    raw["Ketu"] = (norm(xx[0] + 180), xx[3])

    sun_lon = raw["Sun"][0]
    planets = []
    for name in PLANETS:
        plon, speed = raw[name]
        s = sign_index(plon)
        nidx, pada = nakshatra(plon)
        retro = True if name in ("Rahu", "Ketu") else speed < 0
        combust = False
        if name in COMBUST_ORBS:
            orb = COMBUST_ORBS[name][1 if retro else 0]
            sep = abs((plon - sun_lon + 180) % 360 - 180)
            combust = sep < orb
        planets.append(PlanetPosition(
            name=name, longitude=round(plon, 6), speed=round(speed, 6),
            sign=SIGNS[s], sign_index=s, degree=round(plon - s * 30, 6),
            degree_dms=dms(plon - s * 30), nakshatra=NAKSHATRAS[nidx], nakshatra_index=nidx,
            pada=pada, nakshatra_lord=nakshatra_lord(nidx), retrograde=retro, combust=combust,
            dignity=dignity(name, plon), house=_house(s, asc_sign),
            navamsa=SIGNS[navamsa_sign(plon)],
        ))

    by = {p.name: p for p in planets}
    das = vimshottari(by["Moon"].longitude, local_birth, today)

    mars = by["Mars"].sign_index
    mangal = {}
    for ref_name, ref_sign in (("lagna", asc_sign), ("Moon", by["Moon"].sign_index),
                               ("Venus", by["Venus"].sign_index)):
        h = _house(mars, ref_sign)
        mangal[ref_name] = {"house": h, "dosha": h in MANGAL_HOUSES,
                            "note": f"Mars in house {h} from {ref_name}"
                                    + (" -> mangal dosha" if h in MANGAL_HOUSES else " -> no dosha")}

    return Chart(
        jd_ut=jd, utc=utc_birth.isoformat(sep=" "), ayanamsa=round(aya, 6),
        ayanamsa_dms=dms(aya), node_type="true" if true_node else "mean",
        lagna=lagna, planets=planets, dasha_balance=das["balance"],
        mahadashas=das["mahadashas"], current_dasha=das["current"], mangal_dosha=mangal,
    )
