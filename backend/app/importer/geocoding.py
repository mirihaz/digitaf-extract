"""Geocodes a location name/address into lat/lng via OpenStreetMap Nominatim.

Only called for newly-discovered locations (see service.py) — the guide's
~65 real-world locations recur guide to guide, so this only pays its 1
request/sec rate-limit cost once per location, not on every import.
"""

import time

import httpx

_NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
_USER_AGENT = "digitaf-viewer-importer/1.0 (contact: mhazanov92@gmail.com)"
_MIN_INTERVAL_SECONDS = 1.0  # Nominatim's usage policy caps free use at 1 req/sec.

_last_request_at: float = 0.0


def geocode_location(name: str, client: httpx.Client | None = None) -> tuple[float, float] | None:
    # Location names are "Venue Name, Street Address" (e.g. "בניין העירייה,
    # אבן גבירול 69"); Nominatim resolves the street-address part reliably
    # but gets confused by the venue-name prefix, so only that part is used.
    # Virtual/non-physical locations (e.g. "זום") have no comma and are
    # skipped rather than geocoded to a misleading match.
    if "," not in name:
        return None
    street_address = name.rsplit(",", 1)[1].strip()
    if not street_address:
        return None

    global _last_request_at

    elapsed = time.monotonic() - _last_request_at
    if elapsed < _MIN_INTERVAL_SECONDS:
        time.sleep(_MIN_INTERVAL_SECONDS - elapsed)

    owns_client = client is None
    client = client or httpx.Client(timeout=10.0)
    try:
        response = client.get(
            _NOMINATIM_URL,
            params={"q": f"{street_address}, תל אביב", "format": "json", "limit": 1, "countrycodes": "il"},
            headers={"User-Agent": _USER_AGENT},
        )
        _last_request_at = time.monotonic()
        response.raise_for_status()
        results = response.json()
        if not results:
            return None
        return float(results[0]["lat"]), float(results[0]["lon"])
    except (httpx.HTTPError, ValueError, KeyError, IndexError):
        return None
    finally:
        if owns_client:
            client.close()
