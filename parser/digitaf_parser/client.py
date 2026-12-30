"""DigitafClient: fetches a monthly guide item from the Tel Aviv municipality
SharePoint site.

GetItemByViewForEvent is confirmed working: a plain GET, no auth/cookies
required, against a fixed view (the GUIDs and title below never changed
across the samples captured so far — they identify the "main item page
view", not the specific guide). The ItemID it takes is auto-discovered each
run by digitaf_parser.discovery (GetEvBenList, the endpoint that was meant to
list guide items directly, turned out to be dead externally — see that
module's docstring).
"""

import time
from urllib.parse import quote

import httpx

BASE_URL = "https://www.tel-aviv.gov.il"
_VIEW_GUID = "24aa409e-01ed-482e-b0ed-1956972addb1"
_LIST_GUID = "3af57d92-807c-43c5-8d5f-6fd455eb2776"
_FOLDER_GUID = "9dd2da03-5c43-462a-b5b2-d087c179b16c"
_VIEW_TITLE = "תצוגת דף פריט ראשי - לא לגעת"

# The server sometimes drops a connection in the middle of a long scan.
_ATTEMPTS = 4
_RETRY_SECONDS = 2.0

_USER_AGENT = "Mozilla/5.0 (compatible; digitaf-viewer-importer/1.0)"


def fetch_guide_item(item_id: int, client: httpx.Client | None = None) -> dict:
    """Fetches the raw JSON for a monthly guide item by its SharePoint ItemID."""
    url = "/".join(
        [
            BASE_URL,
            "_vti_bin/TlvSP2013PublicSite/TlvItem.svc/GetItemByViewForEvent",
            _VIEW_GUID,
            _LIST_GUID,
            _FOLDER_GUID,
            quote(_VIEW_TITLE, safe=""),
            str(item_id),
        ]
    )
    owns_client = client is None
    client = client or httpx.Client(timeout=30.0)
    try:
        for attempt in range(1, _ATTEMPTS + 1):
            try:
                response = client.get(url, headers={"User-Agent": _USER_AGENT, "Accept": "application/json"})
                break
            except httpx.TransportError:
                if attempt == _ATTEMPTS:
                    raise
                time.sleep(_RETRY_SECONDS * attempt)
        response.raise_for_status()
        return response.json()
    finally:
        if owns_client:
            client.close()


def get_field(item: dict, internal_name: str) -> str | None:
    """Looks up a field's Value from the Fields list in a fetch_guide_item response."""
    # An ItemID that doesn't exist comes back as a normal response with Fields: null.
    for field in item.get("Fields") or []:
        if field.get("InternalName") == internal_name:
            return field.get("Value")
    return None
