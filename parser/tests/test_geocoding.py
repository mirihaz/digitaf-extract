import httpx
import pytest

from digitaf_parser import geocoding
from digitaf_parser.geocoding import geocode_place

HOLON = {"lat": "32.02", "lon": "34.76", "display_name": "16, שדרות דב הוז, חולון, נפת תל אביב"}
LONG_STREET = {
    "lat": "32.07",
    "lon": "34.77",
    "display_name": "דב הוז, תל־אביב–יפו, נפת תל אביב",
    "boundingbox": ["32.06", "32.08", "34.77", "34.78"],
}
SHORT_STREET = {**LONG_STREET, "boundingbox": ["32.069", "32.071", "34.769", "34.771"]}
EXACT = {"lat": "32.081234", "lon": "34.771234", "display_name": "16, דב הוז, תל־אביב–יפו, נפת תל אביב"}


class _Client:
    def __init__(self, *results: dict):
        self.results = list(results)

    def get(self, url: str, params: dict, headers: dict) -> httpx.Response:
        return httpx.Response(200, json=self.results, request=httpx.Request("GET", url))


@pytest.mark.parametrize(
    ("results", "expected"),
    [
        ([HOLON, SHORT_STREET, EXACT], (32.08123, 34.77123)),
        ([SHORT_STREET], (32.07, 34.77)),
        # A marker in another city, or somewhere along a long street, is worse than none.
        ([HOLON], None),
        ([LONG_STREET], None),
        ([], None),
    ],
)
def test_only_a_position_close_to_the_address_gets_a_marker(monkeypatch, results, expected):
    monkeypatch.setattr(geocoding.time, "sleep", lambda seconds: None)

    assert geocode_place("מרכז קהילתי אריק איינשטיין - דוב הוז 16", _Client(*results)) == expected
