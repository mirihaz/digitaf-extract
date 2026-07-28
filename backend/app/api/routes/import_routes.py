from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.importer.service import run_import

router = APIRouter()


def _require_import_token(authorization: str | None = Header(default=None)) -> None:
    expected = f"Bearer {settings.import_api_token}"
    if authorization != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")


@router.post("/api/import", dependencies=[Depends(_require_import_token)])
def trigger_import(db: Session = Depends(get_db)) -> dict:
    raw_import = run_import(db, trigger="manual")
    return {
        "status": raw_import.status,
        "events_count": raw_import.events_count,
        "error_message": raw_import.error_message,
    }
