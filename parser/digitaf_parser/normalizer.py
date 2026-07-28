"""Hebrew guide-text -> structured value normalization.

The monthly guide is free-form editorial text, not a fixed-schema export, so
these normalizers are deliberately best-effort: unrecognized fragments are
left in the title rather than dropped or raising, since the raw HTML/JSON is
always kept alongside the parsed result (see RawImport).
"""

import re
from datetime import date

_DATE_RE = re.compile(r"^\s*(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?\s*[-–,]?\s*")
_DAY_NAME_RE = re.compile(r"(?:יום\s+)?(?:ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)\s*[-–,]?\s*")

_TIME_OF_DAY_PATTERNS = [
    (re.compile(r'אחה["\'״]?\s*צ'), "afternoon"),
    (re.compile(r"צהריים"), "afternoon"),
    (re.compile(r"בוקר"), "morning"),
    (re.compile(r"ערב"), "evening"),
]

# "לגיל/לגילי X-Y" or "לגיל/לגילי X" — age given in years (possibly fractional).
_AGE_YEARS_RANGE_RE = re.compile(r"(?:לגיל(?:י)?|מגיל)\s*(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?))?")
# "X-Y חוד'/חודשים" — age given directly in months.
_AGE_MONTHS_RANGE_RE = re.compile(r"(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*חוד")
# "עד גיל X" — up to age X (years), no explicit minimum.
_AGE_UP_TO_RE = re.compile(r"עד\s*גיל\s*(\d+(?:\.\d+)?)")


def strip_date_prefix(text: str) -> tuple[tuple[int, int, int | None] | None, str]:
    """Returns ((day, month, year_or_None), remainder) or (None, text) if no leading date."""
    match = _DATE_RE.match(text)
    if not match:
        return None, text
    day, month, year = match.groups()
    remainder = text[match.end():]
    remainder = _DAY_NAME_RE.sub("", remainder, count=1)
    return (int(day), int(month), int(year) if year else None), remainder.strip(" -–,")


def resolve_event_date(day: int, month: int, year: int | None, guide_start: date, guide_end: date) -> date:
    if year is not None:
        if year < 100:
            year += 2000
        return date(year, month, day)
    candidate = date(guide_start.year, month, day)
    if candidate < guide_start and guide_end.year != guide_start.year:
        candidate = date(guide_end.year, month, day)
    return candidate


def parse_time_of_day(text: str) -> str | None:
    for pattern, label in _TIME_OF_DAY_PATTERNS:
        if pattern.search(text):
            return label
    return None


def parse_age(text: str) -> tuple[str | None, int | None, int | None]:
    """Returns (age_label, age_min_months, age_max_months)."""
    match = _AGE_MONTHS_RANGE_RE.search(text)
    if match:
        low, high = float(match.group(1)), float(match.group(2))
        return match.group(0).strip(), int(low), int(high)

    match = _AGE_YEARS_RANGE_RE.search(text)
    if match:
        low = float(match.group(1))
        high = float(match.group(2)) if match.group(2) else None
        return (
            match.group(0).strip(),
            round(low * 12),
            round(high * 12) if high is not None else None,
        )

    match = _AGE_UP_TO_RE.search(text)
    if match:
        high = float(match.group(1))
        return match.group(0).strip(), 0, round(high * 12)

    return None, None, None
