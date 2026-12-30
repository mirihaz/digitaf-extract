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

# Developmental stages the guide uses instead of ages, in months: when a stage
# starts, and how long "up to" that stage stretches. Standing from 9 and walking
# from 12 are PRD decisions; the ends overlap a little on purpose, since not
# every baby reaches a stage on time.
_STAGE_START = {"לידה": 0, "זחילה": 6, "עמידה": 9, "הליכה": 12, "צעדים ראשונים": 12}
_STAGE_END = {"לידה": 1, "זחילה": 8, "עמידה": 12, "הליכה": 15, "צעדים ראשונים": 15}
_WORD_AGES = {"חצי שנה": 6, "שנתיים": 24, "שנה": 12, "חודש": 1}

_STAGE = r"(?:לידה|זחילה|עמידה|הליכה|צעדים ראשונים)"
_MONTHS_UNIT = r"(?:חודשים|חוד['׳]?|ח['׳])"
_NUMBER = rf"\d+(?:\.\d+)?(?:\s*{_MONTHS_UNIT})?"
_WORD_AGE = r"(?:חצי שנה|שנתיים|שנה|חודש(?!ים))"
_AGE_WORD = r"(?:גילאי|גילי|גיל)"
_UP_TO = rf"\s*(?:ו?עד|[-–])\s*(?:ל?שלב\s+|ל?{_AGE_WORD}\s+)?"
_END = rf"(?:{_STAGE}|{_NUMBER}|{_WORD_AGE})(?:\s+וצעדים ראשונים)?"

_AGE_PATTERNS = [
    # "הליכה עד גיל 3", "לשלב זחילה עד עמידה וצעדים ראשונים", "לידה-6 חוד'"
    re.compile(rf"(?:שלב\s+)?(?:{_AGE_WORD}\s+)?(?P<low>{_STAGE}){_UP_TO}(?P<high>{_END})"),
    # "גילי 1.5-3", "מגיל 4 ח' עד זחילה", "לגיל 6-16 חוד'"
    re.compile(rf"{_AGE_WORD}\s*(?P<low>{_NUMBER}|{_WORD_AGE}){_UP_TO}(?P<high>{_END})"),
    # "16-36 חודשים"
    re.compile(rf"(?P<low>\d+(?:\.\d+)?)\s*[-–]\s*(?P<high>\d+(?:\.\d+)?\s*{_MONTHS_UNIT})"),
    # "עד גיל 3", "עד שלב זחילה"
    re.compile(rf"עד\s+(?:שלב\s+|{_AGE_WORD}\s+)(?P<high>{_END})"),
    # "מגיל שנה", "גילי 1.5"
    re.compile(rf"{_AGE_WORD}\s*(?P<low>{_NUMBER}|{_WORD_AGE})"),
    # "לשלב זחילה", or a title that ends in "- הליכה". A bare "לידה" is not an
    # age: it also appears in "פילאטיס לאחר לידה".
    re.compile(r"(?:שלב\s+|[-–]\s*(?=\S+\s*$))(?P<only>זחילה|עמידה|הליכה)"),
]

_TITLE_SEPARATOR_RE = re.compile(r"\s+[-–]+\s*|\s*[-–]+\s+")
_TIME_ONLY_RE = re.compile(r"(?:ב?בוקר|ב?ערב|ב?צהריים|אחרי? הצהריים|אחה[\"'״׳]*\s*צ)")
_DAY_ONLY_RE = re.compile(r"(?:ב?יום\s+)?(?:ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)")
_DANGLING_RE = re.compile(r"(?:^|\s)(?:ל|ל?שלב|ל?גילי?|ל?גילאי|מ|ב|ו)(?=$|\s*\()")
# "במיוחד לחנוכה", "חדש!": worth showing, but not the activity's name.
_PROMO_RE = re.compile(r"(?:ב?מיוחד ל|לכבוד |חדש\b).{0,25}")
_STAGE_ONLY_RE = re.compile(rf"(?:ל?שלב\s+)?{_STAGE}")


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


def _to_months(text: str, unit_from: str, stages: dict[str, int]) -> int:
    for stage, months in stages.items():
        if text.startswith(stage):
            return months
    for word, months in _WORD_AGES.items():
        if text.startswith(word):
            return months
    value = float(re.match(r"\d+(?:\.\d+)?", text).group(0))
    return round(value if re.search("ח", unit_from) else value * 12)


def _read_age(match: re.Match) -> tuple[int, int | None] | None:
    groups = match.groupdict()
    if groups.get("only"):
        stage = groups["only"]
        return _STAGE_START[stage], _STAGE_END["עמידה"] if stage == "זחילה" else None

    low, high = groups.get("low"), groups.get("high")
    low_months = 0
    if low:
        # In "6-16 חוד'" the unit is written once, after the second number.
        both_numbers = bool(high) and low[0].isdigit() and high[0].isdigit()
        low_months = _to_months(low, high if both_numbers else low, _STAGE_START)
    if not high:
        return low_months, None
    if "צעדים ראשונים" in high:
        high_months = _STAGE_END["צעדים ראשונים"]
    else:
        high_months = _to_months(high, high, _STAGE_END)
    return (low_months, high_months) if low_months <= high_months else None


def parse_age(text: str) -> tuple[str | None, int | None, int | None]:
    """Returns (age_label, age_min_months, age_max_months).

    Titles often state the age twice ("הליכה עד 3 - פעילות לשלב הליכה עד גיל 3").
    The last mention is the complete one, so that is the one used.
    """
    found: list[tuple[int, int, str, tuple[int, int | None]]] = []
    for pattern in _AGE_PATTERNS:
        for match in pattern.finditer(text):
            # Patterns go from most to least specific, so a later one may not
            # reinterpret a piece of text that is already understood.
            if any(match.start() < end and start < match.end() for start, end, _, _ in found):
                continue
            months = _read_age(match)
            if months is not None:
                label = re.sub(r"\s+", " ", match.group(0)).strip(" -–")
                found.append((match.start(), match.end(), label.removeprefix("שלב ").strip(), months))
    if not found:
        return None, None, None
    _, _, label, (low, high) = max(found)
    return label, low, high


def split_title(text: str) -> tuple[str, str | None]:
    """Splits a guide title into (name, details), dropping the time of day, the
    day name and the age, which the app shows separately."""
    parts = []
    for part in _TITLE_SEPARATOR_RE.split(re.sub(r"[\s*]+", " ", text)):
        for pattern in _AGE_PATTERNS[:-1]:
            part = pattern.sub(" ", part)
        part = re.sub(r"\s+", " ", part).strip(" ,.|-–")
        while _DANGLING_RE.search(part):
            part = _DANGLING_RE.sub("", part).strip(" ,.|-–")
        is_label = (
            _TIME_ONLY_RE.fullmatch(part)
            or _DAY_ONLY_RE.fullmatch(part)
            or _STAGE_ONLY_RE.fullmatch(part)
            or not re.search(r"[^\W\d_]{2}", part)
        )
        if not is_label and part not in parts:
            parts.append(part)
    if not parts:
        return text.strip(), None
    parts.sort(key=lambda part: bool(_PROMO_RE.fullmatch(part)))
    return parts[0], " · ".join(parts[1:]) or None
