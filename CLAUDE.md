# CLAUDE.md

## Read First

Read PRD.md before writing code.

Prefer simplicity over features.

Do not implement anything that is not described in the PRD.

## Stack

Website
- Next.js (static export)
- React
- TypeScript
- Material UI
- TanStack Query
- Leaflet

Data job
- Python
- BeautifulSoup
- GitHub Actions

There is no server and no database. `backend/`, `docker/` and `docker-compose.yml` are the previous version; they are removed once the new version works online.

## Project Structure

```text
digitaf-viewer/
├── frontend/            website
│   └── public/data/     data file written by the job
├── parser/              data job
├── .github/workflows/   schedule and publishing
├── docs/
├── PRD.md
└── CLAUDE.md
```

## Implementation Phases

1. Online job test and age reading
2. Data file
3. Phone screen: days, list, age and filters
4. Map and distance
5. Sharing, then a test with parents

Stop after every phase and wait for user approval. Phases 1-5 above are already approved and can run without stopping.

## Definition of Done

A parent can:
- See today's activities as soon as the app opens
- Filter activities by age, time of day and area
- See what is close, in the list and on the map
- Open the official DigiTaf page
- Share the current view
