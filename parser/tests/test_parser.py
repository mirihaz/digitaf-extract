import json
from datetime import date
from pathlib import Path

from digitaf_parser.client import get_field
from digitaf_parser.parser import parse_guide_html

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


def test_extracts_registration_urls_and_ages():
    _, events = parse_guide_html(_load_dates_html(), date(2026, 6, 24), date(2026, 7, 31))

    with_url = [e for e in events if e.registration_url]
    assert len(with_url) > 100
    assert all(e.registration_url.startswith("http") for e in with_url)

    with_age = [e for e in events if e.age_min_months is not None]
    assert len(with_age) > 50
