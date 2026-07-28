"""BeautifulSoup parsing of the `Dates` field HTML into locations and events.

The guide HTML is one flat sequence of <p> blocks with no consistent tagging
for structure, so this walks them in order and tracks state:

- A short line (no digits) is an area heading (e.g. "יפו", "דרום").
- A line starting with ">>" is a location heading.
- A line wrapped in "**...**" is a virtual/program location (e.g. "זום").
- A line starting with a date ("DD.MM - ...") is an event under the current
  location.
- A line that is only a URL is a trailing link for the event just parsed.
- Anything else (stray descriptive text with no date) is skipped — the raw
  HTML is kept on RawImport so nothing is lost.

Real authoring is inconsistent: a `<br>` is sometimes used instead of a new
`<p>`, so a location heading and its first dated event (or two headings) can
land in the same block. `_split_into_segments` splits a block's text back
into heading/date-event fragments before the main loop processes them.
"""

import re
from datetime import date

from bs4 import BeautifulSoup

from digitaf_parser.normalizer import (
    parse_age,
    parse_time_of_day,
    resolve_event_date,
    strip_date_prefix,
)
from digitaf_parser.schemas import ParsedEvent, ParsedLocation

_URL_ONLY_RE = re.compile(r"^https?://\S+$")
_AREA_MAX_LEN = 6
_INLINE_HEADER_RE = re.compile(r"\*\*([^*]{1,60})\*\*")
_ARROW_RE = re.compile(r">>")
_DAY_NAMES = r"(?:ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)"
_EMBEDDED_DATE_RE = re.compile(
    rf"\d{{1,2}}\.\d{{1,2}}\s*[-–]?\s*(?:(?:יום\s+)?{_DAY_NAMES}\s*[-–]\s*)?(?:בוקר|צהריים|ערב|אחה)"
)
_URL_RE = re.compile(r"https?://\S+")


def _split_into_segments(text: str) -> list[str]:
    """Splits a block on ">>" markers and embedded date/time boundaries that a
    missing paragraph break glued together, so each segment is either a bare
    heading or a single dated event."""
    boundaries = [m.start() for m in _ARROW_RE.finditer(text)]
    boundaries += [m.start() for m in _EMBEDDED_DATE_RE.finditer(text)]
    boundaries = sorted(set(boundaries) | {0})
    segments = []
    for start, end in zip(boundaries, boundaries[1:] + [len(text)]):
        segment = text[start:end].strip(" ,-–")
        if segment:
            segments.append(segment)
    return segments or [text]


def parse_guide_html(html: str, guide_start: date, guide_end: date) -> tuple[list[ParsedLocation], list[ParsedEvent]]:
    soup = BeautifulSoup(html, "lxml")

    locations: dict[str, ParsedLocation] = {}
    events: list[ParsedEvent] = []

    current_area: str | None = None
    current_location: str | None = None
    last_event: ParsedEvent | None = None

    for p in soup.find_all("p"):
        block_text = p.get_text(" ", strip=True)
        if not block_text:
            continue

        if _URL_ONLY_RE.fullmatch(block_text):
            if last_event is not None and last_event.registration_url is None:
                last_event.registration_url = block_text
            continue

        for text in _split_into_segments(block_text):
            if text.startswith(">>"):
                body = text.lstrip(">").strip()
                if not _URL_RE.match(body):
                    current_location = body
                    locations.setdefault(current_location, ParsedLocation(name=current_location, area=current_area))
                    continue
                # "לרכישה >> https://..." is a call-to-action arrow, not a
                # location heading — fall through so any inline "**...**"
                # header or date in the remainder still gets processed.
                text = body

            if text.startswith("**") and text.endswith("**") and len(text) > 4:
                current_location = text.strip("*").strip()
                locations.setdefault(current_location, ParsedLocation(name=current_location, area=None))
                continue

            # A category header can land mid-paragraph (e.g. a promo blurb
            # followed by "**עיר בריאה**" in the same block). Pick up the last
            # such marker as the new current location before falling through
            # to date parsing (which will simply skip this segment).
            inline_headers = _INLINE_HEADER_RE.findall(text)
            if inline_headers:
                current_location = inline_headers[-1].strip()
                locations.setdefault(current_location, ParsedLocation(name=current_location, area=None))

            if len(text) <= _AREA_MAX_LEN and not any(ch.isdigit() for ch in text):
                current_area = text
                current_location = None
                continue

            date_parts, remainder = strip_date_prefix(text)
            if date_parts is None:
                continue

            location_name = current_location or current_area
            if not location_name:
                continue
            locations.setdefault(location_name, ParsedLocation(name=location_name, area=current_area))

            url_match = _URL_RE.search(remainder)
            registration_url = url_match.group(0) if url_match else None
            title = _URL_RE.sub("", remainder).strip(" ,-–")

            age_label, age_min_months, age_max_months = parse_age(title)
            event = ParsedEvent(
                location_name=location_name,
                title=title,
                event_date=resolve_event_date(*date_parts, guide_start=guide_start, guide_end=guide_end),
                time_of_day=parse_time_of_day(title),
                age_label=age_label,
                age_min_months=age_min_months,
                age_max_months=age_max_months,
                registration_url=registration_url,
            )
            events.append(event)
            last_event = event

    return list(locations.values()), events
