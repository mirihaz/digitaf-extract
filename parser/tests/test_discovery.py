from datetime import date

import httpx
import pytest

from digitaf_parser.discovery import discover_current_guide_item_ids


class _FakeResponse:
    def __init__(self, item: dict):
        self._item = item

    def raise_for_status(self) -> None:
        pass

    def json(self) -> dict:
        return self._item


class _MissingResponse:
    def raise_for_status(self) -> None:
        raise httpx.HTTPError("not found")

    def json(self) -> dict:
        raise AssertionError("json() should not be called when raise_for_status() raises")


class _FakeClient:
    """Fakes the subset of httpx.Client used by fetch_guide_item: unknown
    ItemIDs behave like the real API returning something that fails
    raise_for_status(), known ones return their canned item JSON."""

    def __init__(self, items: dict[int, dict]):
        self._items = items

    def get(self, url: str, headers: dict | None = None) -> _FakeResponse | _MissingResponse:
        item_id = int(url.rsplit("/", 1)[-1])
        item = self._items.get(item_id)
        return _MissingResponse() if item is None else _FakeResponse(item)


def _item(link_title: str, start: str, end: str) -> dict:
    return {
        "Fields": [
            {"InternalName": "LinkTitle", "Value": link_title},
            {"InternalName": "BenefitDateStart", "Value": start},
            {"InternalName": "expirationDate", "Value": end},
        ]
    }


JULY_GUIDE = {
    14051: _item("דיגיטף בחודש יולי- הליכה עד גיל 3", "24/06/2026 00:00:00", "31/07/2026 00:00:00"),
    14052: _item("דיגיטף בחודש יולי- לידה עד עמידה", "24/06/2026 00:00:00", "31/07/2026 00:00:00"),
}

AUGUST_GUIDE = {
    14231: _item("דיגיטף בחודש אוגוסט- הליכה עד גיל 3", "28/07/2026 00:00:00", "31/08/2026 00:00:00"),
    14232: _item("דיגיטף בחודש אוגוסט- לידה עד עמידה", "28/07/2026 00:00:00", "31/08/2026 00:00:00"),
}

JULY_15 = date(2026, 7, 15)


def test_reuses_last_known_ids_when_still_current():
    client = _FakeClient(JULY_GUIDE)

    result = discover_current_guide_item_ids(
        [14051, 14052], JULY_15, fallback_seed_id=1, client=client
    )

    assert result == [14051, 14052]


def test_scans_forward_when_last_known_ids_are_stale():
    client = _FakeClient({**JULY_GUIDE, **AUGUST_GUIDE})
    august_today = date(2026, 8, 5)

    result = discover_current_guide_item_ids(
        [14051, 14052], august_today, fallback_seed_id=1, client=client
    )

    assert result == [14231, 14232]


def test_scan_skips_unrelated_items_then_collects_the_contiguous_guide_run():
    items = {
        14049: _item("קונצרט קיץ", "01/06/2026 00:00:00", "30/06/2026 00:00:00"),
        14050: _item("מופע תיאטרון", "01/06/2026 00:00:00", "30/06/2026 00:00:00"),
        **JULY_GUIDE,
        # Same "דיגיטף" prefix as the real guide but missing the "בחודש"
        # marker — must not be picked up, and its presence right after the
        # real pair is what ends the scan.
        14053: _item("דיגיטף: קטנטנים מצטלמים", "01/07/2026 00:00:00", "06/07/2026 00:00:00"),
    }
    client = _FakeClient(items)

    result = discover_current_guide_item_ids([], JULY_15, fallback_seed_id=14048, client=client)

    assert result == [14051, 14052]


def test_scan_stops_once_ids_run_out_after_finding_the_guide():
    client = _FakeClient(JULY_GUIDE)

    result = discover_current_guide_item_ids([], JULY_15, fallback_seed_id=14050, client=client)

    assert result == [14051, 14052]


def test_raises_when_no_current_guide_is_found():
    client = _FakeClient({})

    with pytest.raises(RuntimeError):
        discover_current_guide_item_ids([], JULY_15, fallback_seed_id=14050, client=client)
