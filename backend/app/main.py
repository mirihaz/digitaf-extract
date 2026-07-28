from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.import_routes import router as import_router
from app.core.config import settings
from app.scheduler import start_scheduler

app = FastAPI(title="DigiTaf Viewer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(import_router)


@app.on_event("startup")
def _on_startup() -> None:
    start_scheduler()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
