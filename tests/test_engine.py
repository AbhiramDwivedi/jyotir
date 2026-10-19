"""Checks against independent facts (textbook rules, published charts), not self-output."""

from datetime import datetime

import pytest

from horoscope.chart import (DASHA_ORDER, DASHA_YEARS, NAKSHATRAS, SIGNS, ayanamsa,
                             nakshatra, navamsa_sign, vimshottari)
from horoscope.cli import build_chart
from horoscope.match import YONI_TABLE, guna_milan
from horoscope.place import resolve_timezone

J2000 = 2451545.0


def test_lahiri_ayanamsa_j2000():
    # Lahiri at J2000.0 is 23 deg 51' (published value ~23.853-23.857 deg).
    assert abs(ayanamsa(J2000) - (23 + 51 / 60)) <= 1 / 60


@pytest.mark.parametrize("lon,name,pada", [
    (0.0, "Ashwini", 1),
    (13 + 20 / 60, "Bharani", 1),
    (359.9, "Revati", 4),
])
def test_nakshatra_pada(lon, name, pada):
    idx, p = nakshatra(lon)
    assert (NAKSHATRAS[idx], p) == (name, pada)


@pytest.mark.parametrize("lon,sign", [
    (0.0, "Aries"), (3.0, "Aries"),          # 0-3deg20' Aries -> Aries
    (3.5, "Taurus"), (6.5, "Taurus"),        # 3deg20'-6deg40' Aries -> Taurus
    (30.0, "Capricorn"),                     # 0 Taurus (fixed: starts from 9th)
    (60.0, "Libra"),                         # 0 Gemini (dual: starts from 5th)
    (90.0, "Cancer"),                        # 0 Cancer (movable: starts from itself)
])
def test_navamsa(lon, sign):
    assert SIGNS[navamsa_sign(lon)] == sign


def test_vimshottari_order_and_total():
    assert DASHA_ORDER == ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter",
                           "Saturn", "Mercury"]
    assert sum(DASHA_YEARS.values()) == 120


def test_vimshottari_moon_at_ashwini_start_gives_full_ketu():
    d = vimshottari(0.0, datetime(2000, 1, 1, 12, 0))
    assert d["balance"]["lord"] == "Ketu"
    assert d["balance"]["years"] == pytest.approx(7.0)
    mahas = d["mahadashas"]
    assert [m.lord for m in mahas] == DASHA_ORDER
    assert mahas[0].years == pytest.approx(7.0, abs=0.01)
    assert sum(m.years for m in mahas) == pytest.approx(120, abs=0.02)
    # antardashas of a mahadasha sum to the mahadasha
    venus = mahas[1]
    assert venus.antardashas[0].lord == "Venus"
    assert sum(a.years for a in venus.antardashas) == pytest.approx(20, abs=0.02)


def test_war_time_offset_1943_kolkata():
    # India used UTC+6:30 (war time) in 1942-45.
    tz = resolve_timezone(datetime(1943, 6, 1, 12, 0), 22.57, 88.36, "Asia/Kolkata")
    assert tz.offset_seconds == 6 * 3600 + 30 * 60
    tz2 = resolve_timezone(datetime(1943, 6, 1, 12, 0), 22.57, 88.36)   # via timezonefinder
    assert tz2.zone == "Asia/Kolkata" and tz2.offset_seconds == 23400


def test_fixed_and_lmt_offsets():
    dt = datetime(2000, 1, 1)
    assert resolve_timezone(dt, 0, 0, "+05:30").offset_seconds == 19800
    assert resolve_timezone(dt, 0, 0, "-04:00").offset_seconds == -14400
    assert resolve_timezone(dt, 25.45, 81.85, "LMT").offset_seconds == round(81.85 / 15 * 3600)


def test_nehru_reference_chart():
    # Jawaharlal Nehru, 14 Nov 1889 23:30 LMT, Allahabad. Widely published:
    # Cancer lagna, Moon in Cancer.
    data = build_chart("Nehru", "1889-11-14", "23:30", lat=25.45, lon=81.85, tz="LMT")
    c = data["chart"]
    moon = next(p for p in c["planets"] if p["name"] == "Moon")
    assert c["lagna"]["sign"] == "Cancer"
    assert moon["sign"] == "Cancer"


def test_yoni_table_symmetric_and_enemy_pairs():
    for i in range(14):
        assert YONI_TABLE[i][i] == 4
        for j in range(14):
            assert YONI_TABLE[i][j] == YONI_TABLE[j][i]
    # classical enemy pairs score 0
    enemies = [(0, 8), (1, 13), (2, 11), (3, 12), (4, 10), (5, 6), (7, 9)]
    for a, b in enemies:
        assert YONI_TABLE[a][b] == 0


def test_same_nakshatra_gives_nadi_zero():
    m = {"nak": 3, "sign": 1, "deg": 15.0}
    r = guna_milan(m, dict(m))
    nadi = next(k for k in r["kootas"] if k["koota"] == "Nadi")
    assert nadi["score"] == 0 and r["nadi_dosha"]
    assert 0 <= r["total"] <= 36


def test_guna_milan_hand_checked_pair():
    """Groom Moon Aries 5deg (Ashwini), bride Moon Taurus 15deg (Rohini). By hand:
    Varna  : Aries=Kshatriya, Taurus=Vaishya; groom >= bride           -> 1
    Vashya : both Chatushpada                                           -> 2
    Tara   : Rohini->Ashwini = 25th, 25 mod 9 = 7 (Vadha, bad);
             Ashwini->Rohini = 4th (Kshema, good); one good             -> 1.5
    Yoni   : Horse x Serpent                                            -> 3
    Maitri : Mars x Venus, mutually neutral                             -> 3
    Gana   : Ashwini Deva (groom) x Rohini Manushya (bride)             -> 6
    Bhakoot: Taurus is 2nd from Aries (2/12)                            -> 0, dosha
    Nadi   : Ashwini Adi, Rohini Antya                                  -> 8
    Total 24.5
    """
    r = guna_milan({"nak": 0, "sign": 0, "deg": 5.0}, {"nak": 3, "sign": 1, "deg": 15.0})
    scores = {k["koota"]: k["score"] for k in r["kootas"]}
    assert scores == {"Varna": 1, "Vashya": 2, "Tara": 1.5, "Yoni": 3, "Graha Maitri": 3,
                      "Gana": 6, "Bhakoot": 0, "Nadi": 8}
    assert r["total"] == 24.5
    assert r["bhakoot_dosha"] and not r["nadi_dosha"]


def test_guna_totals_in_range():
    for gn in range(0, 27, 4):
        for bn in range(0, 27, 5):
            g = {"nak": gn, "sign": int(gn * 40 / 3 // 30), "deg": 10.0}
            b = {"nak": bn, "sign": int(bn * 40 / 3 // 30), "deg": 20.0}
            assert 0 <= guna_milan(g, b)["total"] <= 36
