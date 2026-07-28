from datetime import date, time

from pydantic import BaseModel, ConfigDict

from app.schemas.location import LocationOut


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    event_date: date
    start_time: time | None
    time_of_day: str | None
    age_label: str | None
    age_min_months: int | None
    age_max_months: int | None
    registration_url: str | None
    location: LocationOut
