import json
from datetime import date
from pathlib import Path

import pytest

from digitaf_parser import update as job
from digitaf_parser.discovery import find_new_guides
from digitaf_parser.geocoding import extract_street_address
from digitaf_parser.update import merge, read_guide, should_check

JULY = json.loads((Path(__file__).parent / "fixtures" / "get_item_by_view_14051.json").read_text(encoding="utf-8"))
GUIDE = {"id": 1, "title": "יולי", "start": "2026-06-24", "end": "2026-07-31"}


def _activity(activity_id: str, guide_id: int, day: str, place: str = "מקום") -> dict:
    return {"id": activity_id, "guideId": guide_id, "date": day, "place": place, "title": activity_id}


@pytest.mark.parametrize(
    ("today", "expected"),
    [
        (date(2026, 7, 1), False),
        (date(2026, 7, 24), False),
        (date(2026, 7, 25), True),
        (date(2026, 7, 31), True),
        # The next guide is late: keep checking although it's a new month.
        (date(2026, 8, 1), True),
    ],
)
def test_checks_only_when_a_new_guide_is_expected_or_late(today, expected):
    assert should_check(today, [GUIDE]) is expected


def test_reads_the_real_guide():
    guide, areas, activities = read_guide(14051, JULY)

    assert guide["start"] == "2026-06-24"
    assert len(activities) > 200
    assert len({a["id"] for a in activities}) == len(activities)
    assert sum(a["ageMin"] is None for a in activities) < 20
    assert {area for area in areas.values() if area} == {"יפו", "דרום", "מרכז", "צפון"}


def test_a_guide_that_lost_its_activities_is_rejected():
    broken = {"Fields": [f if f["InternalName"] != "Dates" else {**f, "Value": "<p></p>"} for f in JULY["Fields"]]}

    with pytest.raises(RuntimeError):
        read_guide(14051, broken)


def test_new_guide_is_added_next_to_the_current_one():
    old = {
        "guides": [GUIDE],
        "places": [{"name": "מקום", "area": "צפון", "lat": 32.1, "lng": 34.8}],
        "activities": [_activity("july", 1, "2026-07-30")],
    }
    august = {"id": 2, "title": "אוגוסט", "start": "2026-07-28", "end": "2026-08-31"}
    looked_up = []

    data = merge(
        old,
        [(august, {"מקום": None, "חדש": "דרום"}, [_activity("a", 2, "2026-08-02"), _activity("b", 2, "2026-08-03", "חדש")])],
        date(2026, 7, 28),
        lambda name: looked_up.append(name) or (32.0, 34.7),
    )

    assert [a["id"] for a in data["activities"]] == ["july", "a", "b"]
    assert [g["id"] for g in data["guides"]] == [1, 2]
    assert looked_up == ["חדש"]
    assert {p["name"]: p["area"] for p in data["places"]} == {"מקום": "צפון", "חדש": "דרום"}


def test_rereading_a_guide_drops_cancelled_activities_and_past_months():
    old = {
        "guides": [GUIDE],
        "places": [],
        "activities": [_activity("cancelled", 1, "2026-07-30"), _activity("june", 0, "2026-06-30")],
    }

    data = merge(old, [(GUIDE, {}, [_activity("kept", 1, "2026-07-29")])], date(2026, 7, 28), lambda name: None)

    assert [a["id"] for a in data["activities"]] == ["kept"]


def test_failed_update_leaves_the_data_file_untouched(tmp_path, monkeypatch):
    path = tmp_path / "activities.json"
    path.write_text(json.dumps({"guides": [], "places": [], "activities": []}), encoding="utf-8")
    before = path.read_bytes()
    monkeypatch.setattr(job, "find_new_guides", lambda *args: {1: {"Fields": None}})

    with pytest.raises(Exception):
        job.update(path, date(2026, 7, 28))

    assert path.read_bytes() == before


def _guide_item(title: str, end: str) -> dict:
    return {
        "Fields": [
            {"InternalName": "LinkTitle", "Value": title},
            {"InternalName": "BenefitDateStart", "Value": "28/10/2026 00:00:00"},
            {"InternalName": "expirationDate", "Value": end},
        ]
    }


def test_finds_guides_that_are_not_next_to_each_other(monkeypatch):
    # As published for November 2026: 14604 and 14606, with another item between.
    items = {
        104: _guide_item("דיגיטף בחודש נובמבר- הליכה עד גיל 3", "30/11/2026 00:00:00"),
        105: _guide_item("קונצרט", "30/11/2026 00:00:00"),
        106: _guide_item("דיגיטף בחודש נובמבר- לידה עד עמידה", "30/11/2026 00:00:00"),
        107: _guide_item("דיגיטף בחודש ספטמבר", "30/09/2026 00:00:00"),
    }
    monkeypatch.setattr(
        "digitaf_parser.discovery.fetch_guide_item", lambda item_id, client: items.get(item_id, {"Fields": None})
    )

    assert list(find_new_guides(100, date(2026, 10, 29), client=None)) == [104, 106]


@pytest.mark.parametrize(
    ("name", "address"),
    [
        ("מרכז קהילתי בבלי, ירושלמי 18", "ירושלמי 18"),
        ("מרכז קהילתי בית השחמט - טאגור 26", "טאגור 26"),
        ("גן פרפרים לקהילה, שכונת נאות אפקה ב', רובין ראובן 3", "רובין ראובן 3"),
        ("מנחם בגין 150 בבניין WE", "מנחם בגין 150"),
        ("מרכז קהילתי נווה אליעזר שד' ששת הימים 6", "שדרות ששת הימים 6"),
        ("מרכז קהילתי בית תמי - מרכז בעלי המלאכה 16", "מרכז בעלי מלאכה 16"),
        ("סרט עם הבייבי בסינמטק ת\"א", "הארבעה 5"),
        ("זום", None),
    ],
)
def test_finds_the_street_address_in_a_place_name(name, address):
    assert extract_street_address(name) == address
