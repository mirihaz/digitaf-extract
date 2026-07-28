from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.models import Location
from app.db.session import get_db
from app.schemas.location import LocationOut

router = APIRouter()


@router.get("/api/locations", response_model=list[LocationOut])
def list_locations(db: Session = Depends(get_db)) -> list[Location]:
    return db.query(Location).order_by(Location.name).all()
