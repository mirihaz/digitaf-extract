import hashlib
from datetime import datetime

from sqlalchemy.orm import Session

from digitaf_parser.client import fetch_guide_item, get_field
from digitaf_parser.parser import parse_guide_html

from app.core.config import settings
from app.db.models import Event, Location, RawImport
from app.importer.geocoding import geocode_location

_DATE_FIELD_FORMAT = "%d/%m/%Y %H:%M:%S"


def _dedupe_key(location_name: str, event_date, title: str) -> str:
    raw = f"{location_name}|{event_date.isoformat()}|{title}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def run_import(db: Session, trigger: str) -> RawImport:
    raw_import = RawImport(trigger=trigger, source_item_id=str(settings.digitaf_item_id))
    db.add(raw_import)
    db.flush()

    try:
        item = fetch_guide_item(settings.digitaf_item_id)
        dates_html = get_field(item, "Dates") or ""
        guide_start = datetime.strptime(get_field(item, "BenefitDateStart"), _DATE_FIELD_FORMAT).date()
        guide_end = datetime.strptime(get_field(item, "expirationDate"), _DATE_FIELD_FORMAT).date()

        parsed_locations, parsed_events = parse_guide_html(dates_html, guide_start, guide_end)

        locations_by_name = {}
        for parsed_location in parsed_locations:
            location = db.query(Location).filter_by(name=parsed_location.name).one_or_none()
            if location is None:
                coordinates = geocode_location(parsed_location.name)
                location = Location(
                    name=parsed_location.name,
                    area=parsed_location.area,
                    latitude=coordinates[0] if coordinates else None,
                    longitude=coordinates[1] if coordinates else None,
                )
                db.add(location)
                db.flush()
            elif parsed_location.area and location.area != parsed_location.area:
                location.area = parsed_location.area
            locations_by_name[parsed_location.name] = location

        for parsed_event in parsed_events:
            location = locations_by_name[parsed_event.location_name]
            dedupe_key = _dedupe_key(parsed_event.location_name, parsed_event.event_date, parsed_event.title)
            event = db.query(Event).filter_by(dedupe_key=dedupe_key).one_or_none()
            if event is None:
                event = Event(dedupe_key=dedupe_key, source_import_id=raw_import.id)
                db.add(event)
            event.location_id = location.id
            event.title = parsed_event.title
            event.event_date = parsed_event.event_date
            event.time_of_day = parsed_event.time_of_day
            event.age_label = parsed_event.age_label
            event.age_min_months = parsed_event.age_min_months
            event.age_max_months = parsed_event.age_max_months
            event.registration_url = parsed_event.registration_url
            event.source_import_id = raw_import.id

        raw_import.raw_json = item
        raw_import.raw_html = dates_html
        raw_import.events_count = len(parsed_events)
        raw_import.status = "success"
        raw_import.finished_at = datetime.now()
    except Exception as exc:
        raw_import.status = "failed"
        raw_import.error_message = str(exc)
        raw_import.finished_at = datetime.now()

    db.commit()
    return raw_import
