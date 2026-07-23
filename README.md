# DigiTaf Viewer

A lightweight, calendar-first web app for browsing official DigiTaf activities in Tel Aviv.

See [PRD.md](PRD.md) for scope and [CLAUDE.md](CLAUDE.md) for stack/process, and [docs/discovery-summary.md](docs/discovery-summary.md) for the data source.

## Prerequisites

- Docker Desktop (this project is Docker-only — no native Node/Python setup needed)

## Running

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API docs (Swagger): http://localhost:8000/docs
- Backend health check: http://localhost:8000/health

Source under `backend/` and `frontend/` is bind-mounted into the containers, so edits hot-reload without rebuilding.
