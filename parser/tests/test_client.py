import httpx
import pytest

from digitaf_parser import client as client_module
from digitaf_parser.client import fetch_guide_item, get_field


class _FlakyClient:
    def __init__(self, failures: int):
        self.failures = failures

    def get(self, url: str, headers: dict) -> httpx.Response:
        if self.failures:
            self.failures -= 1
            raise httpx.RemoteProtocolError("Server disconnected")
        return httpx.Response(200, json={"Fields": None}, request=httpx.Request("GET", url))


@pytest.fixture(autouse=True)
def _no_waiting(monkeypatch):
    monkeypatch.setattr(client_module.time, "sleep", lambda seconds: None)


def test_a_dropped_connection_is_retried():
    assert fetch_guide_item(1, _FlakyClient(failures=3)) == {"Fields": None}


def test_a_server_that_stays_down_is_an_error():
    with pytest.raises(httpx.RemoteProtocolError):
        fetch_guide_item(1, _FlakyClient(failures=99))


def test_missing_item_has_no_fields():
    assert get_field({"Fields": None}, "LinkTitle") is None
