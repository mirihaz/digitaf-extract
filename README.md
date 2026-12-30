# DigiTaf Viewer

A simple, phone-first web app that answers one question: what can I do with my child today or in the next few days? It shows the official DigiTaf activities in Tel Aviv. It is not an official site.

See [PRD.md](PRD.md) for what it does and why, and [CLAUDE.md](CLAUDE.md) for the stack and process.

## How it works

1. A scheduled job ([.github/workflows/publish.yml](.github/workflows/publish.yml)) reads the official monthly guides with the code in `parser/` and writes `frontend/public/data/activities.json`.
2. The same workflow builds the website in `frontend/` as static files and publishes it to GitHub Pages.

There is no server and no database. If the job fails, the last good version stays online and GitHub emails the owner.

## Running it on your computer

You need Node 22 or newer.

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:3000.

## Updating the activities by hand

You need Python 3.11 or newer. The job takes a few minutes, because the place lookup allows one request per second.

```bash
pip install -e ./parser
python -m digitaf_parser.update frontend/public/data/activities.json --force
```

## Tests

```bash
cd parser && python -m pytest
cd frontend && npm test
```

## Previous version

`backend/`, `docker/` and `docker-compose.yml` belong to the earlier version with a server and a database. They are removed once the new version works online.
