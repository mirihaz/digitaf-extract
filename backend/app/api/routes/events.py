from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.db.models import Event, Location
from app.db.session import get_db
from app.schemas.event import EventOut

router = APIRouter()


@router.get("/api/events", response_model=list[EventOut])
def list_events(
    date_from: date,
    date_to: date | None = None,
    area: str | None = None,
    location_id: int | None = None,
    age_months: int | None = None,
    time_of_day: str | None = None,
    db: Session = Depends(get_db),
) -> list[Event]:
    query = db.query(Event).options(joinedload(Event.location)).join(Location)

    query = query.filter(Event.event_date >= date_from)
    query = query.filter(Event.event_date <= (date_to or date_from))

    if area:
        query = query.filter(Location.area == area)
    if location_id:
        query = query.filter(Event.location_id == location_id)
    if time_of_day:
        query = query.filter(Event.time_of_day == time_of_day)
    if age_months is not None:
        query = query.filter(
            or_(Event.age_min_months.is_(None), Event.age_min_months <= age_months),
            or_(Event.age_max_months.is_(None), Event.age_max_months >= age_months),
        )

    return query.order_by(Event.event_date, Event.start_time).all()
