"""The data job: reads the official guides and writes the website's data file.

Run it with `python -m digitaf_parser.update <path to activities.json>`.

It raises, without touching the file, whenever something looks wrong. The last
good file then stays online and GitHub emails the owner about the failed run.
"""

import argparse
import calendar
import hashlib
import json
import re
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import httpx

from digitaf_parser.client import fetch_guide_item, get_field
from digitaf_parser.discovery import find_new_guides, guide_period
from digitaf_parser.geocoding import geocode_place
from digitaf_parser.normalizer import split_title
from digitaf_parser.parser import parse_guide_html

_TIMEZONE = ZoneInfo("Asia/Jerusalem")
_WINDOW_DAYS = 7
# Where the very first scan starts: November 2026's second guide.
_FIRST_SCAN_AFTER = 14606
# Real guides hold 120-260 activities. Far fewer means the page has changed.
_MIN_ACTIVITIES_PER_GUIDE = 30

_EMPTY = {"updatedAt": None, "guides": [], "places": [], "activities": []}


def should_check(today: date, guides: list[dict]) -> bool:
    """True in the last 7 days of a month, or when no guide covers today."""
    last_day = calendar.monthrange(today.year, today.month)[1]
    if today.day > last_day - _WINDOW_DAYS:
        return True
    return not any(guide["start"] <= today.isoformat() <= guide["end"] for guide in guides)


def _short_id(*parts: object) -> str:
    return hashlib.sha1("|".join(str(part) for part in parts).encode()).hexdigest()[:10]


def read_guide(guide_id: int, item: dict) -> tuple[dict, dict[str, str | None], list[dict]]:
    """Returns (guide, {place name: area}, activities) for one official guide."""
    start, end = guide_period(item)
    locations, events = parse_guide_html(get_field(item, "Dates") or "", start, end)

    activities = []
    for event in events:
        title, details = split_title(event.title)
        if not title:
            continue
        activities.append(
            {
                "id": _short_id(event.location_name, event.event_date, event.time_of_day, title, details, event.age_label),
                "guideId": guide_id,
                "place": event.location_name,
                "date": event.event_date.isoformat(),
                "time": event.time_of_day,
                "title": title,
                "details": details,
                "online": event.location_name == "זום" or "בזום" in event.title,
                "ageLabel": event.age_label,
                "ageMin": event.age_min_months,
                "ageMax": event.age_max_months,
                "url": event.registration_url,
            }
        )
    if len(activities) < _MIN_ACTIVITIES_PER_GUIDE:
        raise RuntimeError(f"Guide {guide_id} has only {len(activities)} activities; its format may have changed")

    guide = {
        "id": guide_id,
        "title": get_field(item, "LinkTitle"),
        "start": start.isoformat(),
        "end": end.isoformat(),
    }
    return guide, {location.name: location.area for location in locations}, activities


def merge(old: dict, fresh: list[tuple[dict, dict, list[dict]]], today: date, locate) -> dict:
    """Adds the fresh guides to the existing data. A guide that was read again
    replaces its earlier version, so corrections and cancellations show up."""
    fresh_ids = {guide["id"] for guide, _, _ in fresh}
    first_of_month = today.replace(day=1).isoformat()

    guides = [guide for guide in old["guides"] if guide["id"] not in fresh_ids and guide["end"] >= first_of_month]
    guides += [guide for guide, _, _ in fresh]

    activities = {a["id"]: a for a in old["activities"] if a["guideId"] not in fresh_ids}
    areas = {place["name"]: place["area"] for place in old["places"]}
    for _, guide_areas, guide_activities in fresh:
        for name, area in guide_areas.items():
            areas[name] = area or areas.get(name)
        for activity in guide_activities:
            # The two age-group guides sometimes list the same activity.
            activities.setdefault(activity["id"], activity)
    kept = sorted(
        (a for a in activities.values() if a["date"] >= first_of_month),
        key=lambda a: (a["date"], a["place"], a["title"], a["id"]),
    )

    known = {place["name"]: place for place in old["places"]}
    places = []
    for name in sorted({a["place"] for a in kept}):
        place = known.get(name) or {"name": name, "lat": None, "lng": None}
        if place["lat"] is None:
            place["lat"], place["lng"] = locate(name) or (None, None)
        places.append({"name": name, "area": areas.get(name), "lat": place["lat"], "lng": place["lng"]})

    return {
        "updatedAt": today.isoformat(),
        "guides": sorted(guides, key=lambda guide: guide["id"]),
        "places": places,
        "activities": kept,
    }


def update(path: Path, today: date, force: bool = False) -> bool:
    """Returns True if the data file was rewritten."""
    old = json.loads(path.read_text(encoding="utf-8")) if path.exists() else _EMPTY
    if not force and not should_check(today, old["guides"]):
        print("Nothing to do: not the last week of the month, and today is covered.")
        return False

    with httpx.Client(timeout=30.0) as client:
        items = {
            guide["id"]: fetch_guide_item(guide["id"], client)
            for guide in old["guides"]
            if guide["end"] >= today.isoformat()
        }
        newest_known = max((guide["id"] for guide in old["guides"]), default=_FIRST_SCAN_AFTER)
        items |= find_new_guides(newest_known, today, client)
        if not items:
            print("The new guide has not been published yet.")
            return False
        fresh = [read_guide(guide_id, item) for guide_id, item in sorted(items.items())]
        data = merge(old, fresh, today, lambda name: geocode_place(name, client))

    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    # One activity per line keeps the file small and its history readable.
    text = re.sub(r'(?<=[\[,])(?=\{"(?:id|name)":)', "\n", text)
    path.write_text(text + "\n", encoding="utf-8", newline="\n")
    located = sum(place["lat"] is not None for place in data["places"])
    print(f"Guides: {', '.join(guide['title'] for guide in data['guides'])}")
    print(f"{len(data['activities'])} activities, {len(data['places'])} places, {located} on the map")
    return True


def main() -> None:
    cli = argparse.ArgumentParser(description="Updates the DigiTaf Viewer data file.")
    cli.add_argument("path", type=Path)
    cli.add_argument("--force", action="store_true", help="check even outside the last week of the month")
    args = cli.parse_args()
    update(args.path, datetime.now(_TIMEZONE).date(), args.force)


if __name__ == "__main__":
    main()
