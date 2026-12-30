"""Auto-discovers the current month's guide ItemID(s).

GetEvBenList (docs/discovery-summary.md) was meant to list guide items so the
current one could be found without hardcoding an ID, but as of 2026-08 it's
dead externally: every payload variant returns a genuine SharePoint 400,
including the exact production JS payload replayed byte-for-byte — a
server-side failure, not a payload/auth problem on our end.

Instead this scans forward through GetItemByViewForEvent, which is confirmed
to work unauthenticated for any ItemID (IDs are dense but shared with
unrelated municipal content, not DigiTaf-specific). A guide item is
identified by its LinkTitle containing "בחודש" (the guide's title pattern is
"דיגיטף בחודש <month>" — plain "דיגיטף" alone also matches unrelated one-off
events) combined with today falling inside [BenefitDateStart, expirationDate].

Each month's guide is split across more than one consecutive ItemID (e.g. one
per age group), so this returns a list, not a single ID.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime

import httpx

from digitaf_parser.client import fetch_guide_item, get_field

_DATE_FIELD_FORMAT = "%d/%m/%Y %H:%M:%S"
_GUIDE_TITLE_MARKER = "בחודש"
_MAX_SCAN = 500


def _covers_today(item: dict, today: date) -> bool:
    start_raw = get_field(item, "BenefitDateStart")
    end_raw = get_field(item, "expirationDate")
    if not start_raw or not end_raw:
        return False
    start = datetime.strptime(start_raw, _DATE_FIELD_FORMAT).date()
    end = datetime.strptime(end_raw, _DATE_FIELD_FORMAT).date()
    return start <= today <= end


def _is_current_guide(item: dict, today: date) -> bool:
    title = get_field(item, "LinkTitle") or ""
    return _GUIDE_TITLE_MARKER in title and _covers_today(item, today)


def discover_current_guide_item_ids(
    last_known_ids: list[int],
    today: date,
    fallback_seed_id: int,
    client: httpx.Client | None = None,
) -> list[int]:
    """Returns the ItemID(s) of the guide that covers `today`.

    Reuses `last_known_ids` unchanged if they're all still current (the
    common case: re-run every 6 hours within the same active month). Only
    scans forward, past the highest known ID, once they've gone stale.
    `fallback_seed_id` is only used to seed the very first scan, when there
    is no prior successful import to read `last_known_ids` from.
    """
    owns_client = client is None
    client = client or httpx.Client(timeout=30.0)
    try:
        if last_known_ids:
            items = [fetch_guide_item(item_id, client) for item_id in last_known_ids]
            if all(_covers_today(item, today) for item in items):
                return list(last_known_ids)
            scan_start = max(last_known_ids)
        else:
            scan_start = fallback_seed_id

        found: list[int] = []
        for candidate_id in range(scan_start + 1, scan_start + 1 + _MAX_SCAN):
            try:
                item = fetch_guide_item(candidate_id, client)
            except httpx.HTTPError:
                if found:
                    break
                continue
            if _is_current_guide(item, today):
                found.append(candidate_id)
            elif found:
                break

        if not found:
            raise RuntimeError(
                f"Could not find the current guide by scanning IDs "
                f"{scan_start + 1}-{scan_start + _MAX_SCAN}"
            )
        return found
    finally:
        if owns_client:
            client.close()


# How many IDs in a row may be missing or empty before the scan decides it has
# reached the newest item on the site.
_MAX_GAP = 60
# A few at a time: a month is roughly 200 items, and this is someone else's server.
_PARALLEL_REQUESTS = 4


def is_monthly_guide(item: dict) -> bool:
    title = get_field(item, "LinkTitle") or ""
    return "דיגיטף" in title and _GUIDE_TITLE_MARKER in title


def guide_period(item: dict) -> tuple[date, date]:
    start, end = (
        datetime.strptime(get_field(item, field) or "", _DATE_FIELD_FORMAT).date()
        for field in ("BenefitDateStart", "expirationDate")
    )
    return start, end


def find_new_guides(after_id: int, today: date, client: httpx.Client) -> dict[int, dict]:
    """Returns every monthly guide newer than `after_id` that hasn't ended yet.

    Unlike discover_current_guide_item_ids (used by the previous backend), this
    looks ahead even while the current guide is valid, since next month's guide
    is published a few days before this month's one ends.
    """
    def fetch(item_id: int) -> dict | None:
        try:
            return fetch_guide_item(item_id, client)
        except (httpx.HTTPStatusError, ValueError):
            return None

    guides: dict[int, dict] = {}
    gap = 0
    first_id = after_id + 1
    with ThreadPoolExecutor(_PARALLEL_REQUESTS) as pool:
        while gap < _MAX_GAP:
            batch = range(first_id, first_id + _MAX_GAP)
            for item_id, item in zip(batch, pool.map(fetch, batch)):
                if item is None or not get_field(item, "LinkTitle"):
                    gap += 1
                    continue
                gap = 0
                if is_monthly_guide(item) and guide_period(item)[1] >= today:
                    guides[item_id] = item
            first_id = batch.stop
    return guides
