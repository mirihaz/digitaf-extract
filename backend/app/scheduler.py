import calendar
from datetime import datetime
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler

from app.core.config import settings
from app.db.session import SessionLocal
from app.importer.service import run_import

scheduler = BackgroundScheduler()

# PRD: automatic import only runs in the last 7 days of the month (when a new
# monthly guide is expected to appear), polling every 6 hours within that
# window rather than all month long.
_AUTO_IMPORT_WINDOW_DAYS = 7


def _within_import_window(now: datetime) -> bool:
    last_day_of_month = calendar.monthrange(now.year, now.month)[1]
    return now.day > last_day_of_month - _AUTO_IMPORT_WINDOW_DAYS


def _run_scheduled_import() -> None:
    if not _within_import_window(datetime.now(ZoneInfo(settings.tz))):
        return
    db = SessionLocal()
    try:
        run_import(db, trigger="scheduled")
    finally:
        db.close()


def start_scheduler() -> None:
    scheduler.add_job(_run_scheduled_import, "interval", hours=6, id="digitaf_import")
    scheduler.start()
