"""Looks up a place's coordinates with OpenStreetMap Nominatim.

Only called for places that aren't in the data file yet: the guide's places
recur from month to month, so the 1 request/second limit is paid once each.
"""

import re
import time

import httpx

_NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
_USER_AGENT = "digitaf-viewer-importer/1.0 (+https://github.com)"
_MIN_INTERVAL_SECONDS = 1.1  # Nominatim's usage policy caps free use at 1 req/sec.

# How OpenStreetMap writes the city. A street name can also exist in a
# neighboring city, and a marker there is worse than no marker.
_CITY = "תל־אביב–יפו"

# Spellings the guide uses that OpenStreetMap doesn't know.
_SPELLING = {
    "לאונדרו": "לאונרדו",
    "בעלי המלאכה": "בעלי מלאכה",
    "ארלוזרוב": "ארלוזורוב",
    "שד' ": "שדרות ",
    "דוב הוז": "דב הוז",
    "- חשמונאים 96": "- החשמונאים 96",
}
# Places whose name holds no usable address.
_ADDRESSES = {
    "סינמטק": "הארבעה 5",
    "סלון דובנוב": "השופטים 37",
    "מרכז קהילתי גלילות": "2379",
}
# OpenStreetMap files this Tel Aviv address under Ramat Gan.
_COORDINATES = {"מרכז קהילתי מגיד": (32.0924, 34.7792)}

_SHORT_STREET_DEGREES = 0.008  # roughly 900 m north-south, 750 m east-west

_HOUSE_NUMBER_RE = re.compile(r"^(?P<street>.*?[^\W\d_].*?)\s+(?P<number>\d+)\b")
_last_request_at = 0.0


def extract_street_address(name: str) -> str | None:
    """Place names are "Venue, Street 12" or "Venue - Street 12". Nominatim
    gets confused by the venue, so only "Street 12" is looked up."""
    for place, address in _ADDRESSES.items():
        if place in name:
            return address
    for guide_spelling, map_spelling in _SPELLING.items():
        name = name.replace(guide_spelling, map_spelling)
    for part in re.split(r",|\s[-–]\s|[-–]\s", name)[1:]:
        match = _HOUSE_NUMBER_RE.match(part.strip())
        if match:
            return f"{match.group('street').strip()} {match.group('number')}"
    # No separator: "מנחם בגין 150 בבניין WE", or "... שד' ששת הימים 6".
    match = _HOUSE_NUMBER_RE.match(re.sub(r"^.*\b(?=(?:שדרות|רחוב)\s)", "", name))
    return f"{match.group('street').strip()} {match.group('number')}" if match else None


def _is_short(street: dict) -> bool:
    south, north, west, east = map(float, street["boundingbox"])
    return north - south < _SHORT_STREET_DEGREES and east - west < _SHORT_STREET_DEGREES


def geocode_place(name: str, client: httpx.Client) -> tuple[float, float] | None:
    for place, coordinates in _COORDINATES.items():
        if place in name:
            return coordinates
    address = extract_street_address(name)
    if address is None:
        return None
    house_number = address.split()[-1]

    global _last_request_at
    time.sleep(max(0.0, _MIN_INTERVAL_SECONDS - (time.monotonic() - _last_request_at)))
    try:
        response = client.get(
            _NOMINATIM_URL,
            params={"q": f"{address}, תל אביב", "format": "json", "limit": 5, "countrycodes": "il"},
            headers={"User-Agent": _USER_AGENT},
        )
        response.raise_for_status()
        in_city = [result for result in response.json() if _CITY in result["display_name"]]
        exact = [r for r in in_city if re.search(rf"\b{house_number}\b", r["display_name"])]
        # Without the house number it is the middle of the street: fine for a
        # short street, misleading for a long one.
        match = next(iter(exact or filter(_is_short, in_city)))
        lat, lng = float(match["lat"]), float(match["lon"])
    except (httpx.HTTPError, ValueError, KeyError, StopIteration):
        return None
    finally:
        _last_request_at = time.monotonic()

    return round(lat, 5), round(lng, 5)
