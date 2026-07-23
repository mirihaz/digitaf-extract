# CLAUDE.md

## Read First

Read PRD.md before writing code.

Prefer simplicity over features.

Do not implement anything that is not described in the PRD.

## Stack

Frontend
- Next.js
- React
- TypeScript
- Material UI
- TanStack Query
- Leaflet

Backend
- FastAPI
- Python
- SQLAlchemy
- Alembic
- BeautifulSoup
- APScheduler

Database
- PostgreSQL

Infrastructure
- Docker Compose

## Project Structure

```text
digitaf-viewer/
├── frontend/
├── backend/
├── parser/
├── docker/
├── docs/
├── PRD.md
└── CLAUDE.md
```

## Implementation Phases

1. Project setup
2. Database
3. Importer
4. Backend API
5. Frontend
6. Map
7. Polish

Stop after every phase and wait for user approval.

## Definition of Done

A parent can:
- Browse activities
- Filter activities
- View the map
- Open the official DigiTaf page
- Share the current view
