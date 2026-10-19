"""Chart styles, the presentation layer and the Markdown/PDF exporters.

Fixtures are computed for public figures (Nehru, Indira Gandhi); never use private charts.
"""

import json
import subprocess
import sys
from pathlib import Path

import pytest
from pypdf import PdfReader

from horoscope.chart import MANGAL_HOUSES, PLANETS
from horoscope.cli import build_chart
from horoscope.export import ExportError, export, formats
from horoscope.match import guna_milan, moon_of
from horoscope.render import render_chart
from horoscope.styles import ChartStyle, get_style, names
from horoscope.styles.north import HOUSES

FIXTURES = Path(__file__).parent / "fixtures"
CANCER, PISCES = 3, 11


@pytest.fixture(scope="module")
def nehru():
    # 14 Nov 1889 23:30 LMT, Allahabad: Cancer lagna (published chart).
    return build_chart("Jawaharlal Nehru", "1889-11-14", "23:30", lat=25.45, lon=81.85, tz="LMT")


@pytest.fixture(scope="module")
def indira():
    # 19 Nov 1917 23:11 IST-equivalent (+05:30), Allahabad.
    return build_chart("Indira Gandhi", "1917-11-19", "23:11", lat=25.45, lon=81.85, tz="+05:30")


# ---------------------------------------------------------------- styles

@pytest.mark.parametrize("name", ["north", "south"])
def test_styles_satisfy_interface(name):
    assert name in names()
    st = get_style(name)
    assert isinstance(st, ChartStyle)
    for lagna in range(12):
        cells = st.cells(lagna)
        assert sorted(c.sign for c in cells) == list(range(12))
        assert [c.sign for c in cells if c.is_lagna] == [lagna]


def test_default_style_is_north_and_unknown_rejected():
    assert get_style().name == "north"
    with pytest.raises(ValueError):
        get_style("east")


def test_north_houses_rotate_signs_from_lagna():
    cells = {c.key: c.sign for c in get_style("north").cells(CANCER)}
    assert cells[1] == CANCER                 # house 1 holds sign 4 (Cancer)
    assert cells[2] == 4                      # house 2 Leo
    assert cells[7] == 9                      # house 7 Capricorn
    assert cells[12] == 2                     # house 12 Gemini


def _inside(pt, poly):
    """Ray-casting point-in-polygon."""
    x, y = pt
    n, inside = len(poly), False
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            inside = not inside
    return inside


def _strings(d):
    from reportlab.graphics.shapes import String
    return [s for s in d.contents if isinstance(s, String)]


def test_north_drawing_puts_sign_numbers_in_the_right_houses():
    from horoscope.export.pdf import theme
    size = 200.0
    d = get_style("north").drawing(CANCER, {CANCER: ["Mo"]}, "D1", size, theme)
    # House 1 is the top-centre diamond.
    assert _inside((0.5, 0.8), HOUSES[1][0])
    found = {}
    for s in _strings(d):
        if s.text.isdigit():
            pt = (s.x / size, (s.y + 2.5) / size)
            houses = [h for h, (poly, *_rest) in HOUSES.items() if _inside(pt, poly)]
            assert len(houses) == 1, (s.text, pt)
            found[houses[0]] = int(s.text)
    assert found == {h: (CANCER + h - 1) % 12 + 1 for h in range(1, 13)}
    asc = next(s for s in _strings(d) if s.text == "Asc")
    assert _inside((asc.x / size, asc.y / size), HOUSES[1][0])


def test_south_grid_fixed_signs_and_asc_cell():
    st = get_style("south")
    cells = {c.key: c for c in st.cells(CANCER)}
    assert cells[(0, 0)].sign == PISCES       # Pisces top-left
    assert cells[(0, 1)].sign == 0            # Aries next, clockwise
    assert cells[(3, 3)].sign == 5            # Virgo bottom-right
    assert [k for k, c in cells.items() if c.is_lagna] == [(1, 3)]   # Cancer, right column

    from horoscope.export.pdf import theme
    size = 200.0
    d = st.drawing(CANCER, {}, "D1", size, theme)
    asc = next(s for s in _strings(d) if s.text == "Asc")
    w = size / 4
    assert 3 * w < asc.x < 4 * w and size - 2 * w < asc.y < size - w


# ---------------------------------------------------------------- markdown

def test_south_markdown_grid_unchanged_from_pre_refactor(nehru):
    expected = (FIXTURES / "nehru_south_grids.md").read_text(encoding="utf-8")
    assert expected.startswith("## Rasi chart (D1)")
    assert expected in render_chart(nehru, "south")


def test_north_markdown_lists_houses_from_lagna(nehru):
    md = render_chart(nehru)                  # default style
    assert "| 1 (Asc) | Cancer | Mo |" in md  # Nehru: Moon in the Cancer lagna
    assert "```" not in md


def test_mangal_houses_are_north_indian_set():
    assert MANGAL_HOUSES == {1, 4, 7, 8, 12}


# ---------------------------------------------------------------- pdf

def _pdf_text(path: Path) -> str:
    return "\n".join(p.extract_text() for p in PdfReader(path).pages)


@pytest.mark.parametrize("style", ["north", "south"])
def test_chart_pdf_contents(nehru, tmp_path, style):
    out = export("chart", "pdf", nehru, tmp_path / "nehru.pdf", style=style)
    assert out.read_bytes()[:4] == b"%PDF"
    text = _pdf_text(out)
    for needle in ["Jawaharlal Nehru", "Cancer", "Vimshottari", "°", *PLANETS]:
        assert needle in text, needle


def test_match_pdf_contains_total(nehru, indira, tmp_path):
    res = guna_milan(moon_of(nehru), moon_of(indira))
    out = export("match", "pdf", {"groom": nehru, "bride": indira, "result": res},
                 tmp_path / "m.pdf")
    text = _pdf_text(out)
    assert out.read_bytes()[:4] == b"%PDF"
    assert f"{res['total']:g}" in text and "36" in text
    for k in res["kootas"]:
        assert k["koota"] in text
    assert "cancellations" in text            # the caveat text


def test_registry_lists_formats():
    assert formats("chart") == ["markdown", "pdf"]
    with pytest.raises(ExportError):
        export("chart", "docx", {}, "x.docx")


# ---------------------------------------------------------------- coupling

_CHILD = r"""
import json, sys
from pathlib import Path
data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out = Path(sys.argv[2])
from horoscope.export import export
export("chart", "pdf", data, out / "c.pdf", style="north")
export("chart", "pdf", data, out / "s.pdf", style="south")
export("chart", "markdown", data, out / "c.md", style="south")
export("match", "pdf", {"groom": data, "bride": data, "result": json.loads(sys.argv[3])},
       out / "m.pdf")
bad = sorted(m for m in ("swisseph", "horoscope.chart", "horoscope.place", "horoscope.match")
             if m in sys.modules)
print("LOADED:" + ",".join(bad))
"""


def test_exporters_do_not_import_computation(nehru, tmp_path):
    src = tmp_path / "nehru.json"
    src.write_text(json.dumps(nehru), encoding="utf-8")
    res = guna_milan(moon_of(nehru), moon_of(nehru))
    r = subprocess.run([sys.executable, "-c", _CHILD, str(src), str(tmp_path), json.dumps(res)],
                       capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    assert r.stdout.strip().splitlines()[-1] == "LOADED:"
    assert (tmp_path / "m.pdf").exists()


def test_missing_reportlab_gives_clear_error(nehru, tmp_path):
    code = ("import sys; sys.modules['reportlab'] = None\n"
            "from horoscope.export import export, ExportError\n"
            "try:\n    export('chart', 'pdf', {}, 'x.pdf')\n"
            "except ExportError as e:\n    print('ERR', e)\n")
    r = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    assert "ERR" in r.stdout and "reportlab" in r.stdout
