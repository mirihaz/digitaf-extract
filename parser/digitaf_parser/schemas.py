# Plain, DB-agnostic data shapes shared by the importer.

from datetime import date

from pydantic import BaseModel


class ParsedLocation(BaseModel):
    name: str
    area: str | None = None


class ParsedEvent(BaseModel):
    location_name: str
    title: str
    event_date: date
    time_of_day: str | None = None
    age_label: str | None = None
    age_min_months: int | None = None
    age_max_months: int | None = None
    registration_url: str | None = None
