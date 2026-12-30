import json
from datetime import date
from pathlib import Path

from digitaf_parser.client import get_field
from digitaf_parser.parser import parse_guide_html

_ZWSP = "​"

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "get_item_by_view_14051.json"


def _load_dates_html() -> str:
    with FIXTURE_PATH.open(encoding="utf-8") as f:
        item = json.load(f)
    return get_field(item, "Dates")


def test_parses_real_guide_into_locations_and_events():
    locations, events = parse_guide_html(_load_dates_html(), date(2026, 6, 24), date(2026, 7, 31))

    assert len(locations) > 50
    assert len(events) > 150
    assert all(e.event_date >= date(2026, 6, 24) for e in events)
    assert all(e.event_date <= date(2026, 7, 31) for e in events)

    location_names = {loc.name for loc in locations}
    assert "זום" in location_names

    areas = {loc.area for loc in locations if loc.area}
    assert areas == {"יפו", "דרום", "מרכז", "צפון"}


def test_ignores_zero_width_space_only_paragraph_as_area_heading():
    # A stray <p> containing only a zero-width space (a Google Docs export
    # artifact) must not be misread as an area heading -- it would otherwise
    # silently steal every following location into a bogus, unselectable
    # "area" instead of leaving them with no area.
    html = (
        f"<p>{_ZWSP}</p>"
        "<p>&gt;&gt; מתנ&quot;ס לדוגמה, רחוב הדוגמה 1</p>"
        "<p>09.08 - אחה&quot;צ - אירוע לדוגמה</p>"
        "<p>דרום</p>"
        "<p>&gt;&gt; מקום בדרום, רחוב הדוגמה 2</p>"
        "<p>10.08 - בוקר - אירוע נוסף</p>"
    )

    locations, events = parse_guide_html(html, date(2026, 8, 1), date(2026, 8, 31))

    by_name = {loc.name: loc for loc in locations}
    assert by_name["מתנ\"ס לדוגמה, רחוב הדוגמה 1"].area is None
    assert by_name["מקום בדרום, רחוב הדוגמה 2"].area == "דרום"
    assert len(events) == 2


def test_extracts_registration_urls_and_ages():
    _, events = parse_guide_html(_load_dates_html(), date(2026, 6, 24), date(2026, 7, 31))

    with_url = [e for e in events if e.registration_url]
    assert len(with_url) > 100
    assert all(e.registration_url.startswith("http") for e in with_url)

    with_age = [e for e in events if e.age_min_months is not None]
    assert len(with_age) > 50


def test_city_areas_are_recognized_in_every_markup():
    html = (
        "<p>**דרום**</p><p>&gt;&gt; מקום א, רחוב 1</p><p>02.07 - בוקר - אירוע</p>"
        "<p>צפון</p><p>&gt;&gt; מקום ב, רחוב 2</p><p>03.07 - בוקר - אירוע</p>"
    )

    locations, _ = parse_guide_html(html, date(2026, 7, 1), date(2026, 7, 31))

    assert {loc.name: loc.area for loc in locations} == {"מקום א, רחוב 1": "דרום", "מקום ב, רחוב 2": "צפון"}


def test_unmarked_heading_does_not_credit_events_to_the_previous_place():
    html = (
        "<p>**סינמטק, הארבעה 5**</p><p>02.07 - בוקר - סרט</p>"
        "<p>סיורים במוסדות תרבות</p><p>03.07 - בוקר - מוזיאון</p>"
    )

    _, events = parse_guide_html(html, date(2026, 7, 1), date(2026, 7, 31))

    assert [e.location_name for e in events] == ["סינמטק, הארבעה 5", "סיורים במוסדות תרבות"]


def test_impossible_date_costs_one_event_only():
    html = "<p>&gt;&gt; מקום, רחוב 1</p><p>31.6 - בוקר - שגוי</p><p>30.6 - בוקר - תקין</p>"

    _, events = parse_guide_html(html, date(2026, 6, 1), date(2026, 6, 30))

    assert [e.title for e in events] == ["בוקר - תקין"]


def test_event_glued_to_its_place_is_split_even_without_a_time_of_day():
    html = "<p>&gt; &gt; מקום, רחוב 6 12.1 - יום שלישי - חיליק החילזון - גילי 2-3</p>"

    locations, events = parse_guide_html(html, date(2026, 12, 30), date(2027, 1, 31))

    assert [loc.name for loc in locations] == ["מקום, רחוב 6"]
    assert [(e.event_date, e.time_of_day) for e in events] == [(date(2027, 1, 12), None)]
