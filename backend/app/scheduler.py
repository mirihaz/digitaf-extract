from apscheduler.schedulers.background import BackgroundScheduler

from app.db.session import SessionLocal
from app.importer.service import run_import

scheduler = BackgroundScheduler()


def _run_scheduled_import() -> None:
    db = SessionLocal()
    try:
        run_import(db, trigger="scheduled")
    finally:
        db.close()


def start_scheduler() -> None:
    scheduler.add_job(_run_scheduled_import, "interval", hours=6, id="digitaf_import")
    scheduler.start()
