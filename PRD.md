# DigiTaf Viewer — PRD

## Read This First

DigiTaf Viewer is intentionally simple.

Its purpose is **not** to replace the official DigiTaf website, but to provide a faster and more intuitive way for parents to discover DigiTaf activities.

Whenever there is a choice between adding another feature or keeping the application simple, choose simplicity.

## Goal

Build a lightweight responsive web application that imports official DigiTaf events and presents them in a calendar-first experience.

Parents can:
- Browse a calendar
- Filter activities
- Select a day
- View activities
- View locations on a map
- Open the official DigiTaf event page
- Share the current view

## Non Goals

- Event management
- Booking
- CMS
- Reviews
- User accounts (MVP)
- Favorites (MVP)
- Notifications (MVP)

## Target Users

Parents in Tel Aviv using DigiTaf.

## MVP

### Calendar
- Month / Week / Day
- Responsive
- Current month by default

### Filters
- Area
- Location
- Age
- Time of day

### Daily Activities
Sorted by start time.

### Event Card
Entire card opens the official DigiTaf page.

### Map
One marker per location.

### Sharing
State stored in URL.

## Import

Automatic:
- Last 7 days of month
- Every 6 hours

Manual:
- Protected endpoint

## Technology

Frontend:
- Next.js
- React
- TypeScript
- Material UI

Backend:
- FastAPI
- Python
- PostgreSQL
- SQLAlchemy
- BeautifulSoup

Infrastructure:
- Docker Compose
