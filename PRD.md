# DigiTaf Viewer — PRD

## Read This First

DigiTaf Viewer is intentionally simple.

Its purpose is **not** to replace the official DigiTaf website, but to provide a faster and more intuitive way for parents to discover DigiTaf activities.

Whenever there is a choice between adding another feature or keeping the application simple, choose simplicity.

**The app opens on the answer, with no steps before it.**

## The Problem

On the official page it takes many steps to reach an activity, the filters are uncomfortable, and it is hard to see what is where and how close it is.

## Goal

Answer one question quickly: *what can I do with my child today or in the next few days?*

## Target Users

Any parent in Tel Aviv using DigiTaf, usually on a phone and with one hand free. Hebrew only.

## Non Goals

- Event management
- Booking
- CMS
- Reviews
- User accounts
- Favorites
- Notifications
- Tracking of parents
- More than one child (add only if test parents ask for it)

## The Screen

Phone first. A computer shows the same page with more room.

### Days
- Opens on today. If today has no activities, opens on the next day that does.
- A row of days on top: today, tomorrow, and so on.
- A small button opens a month calendar.
- A day with no guide yet says that its activities were not published yet, and links to the official page.

### Child's Age
- The parent picks the child's birth month and year once. It is optional and can be changed at any time.
- It is saved on the phone only, and the age updates by itself.
- Activities that state no age appear below the matching ones, under "לא צוין גיל".
- Developmental stages count as ages: crawling from 6 months, standing from 9 months, walking from 12 months. The card always shows the guide's own words.

### Filters
Buttons, one tap each:
- Near me
- Time of day: morning, afternoon, evening
- Area

There is no list of places. The map does that job.

### Near Me
- Uses the phone's location. A parent who refuses can choose an area instead.
- The location stays on the phone. It is never sent to a server of ours and never saved.
- Distance is a straight line, for example "1.2 ק״מ".

### Activity List
- Grouped by morning, afternoon and evening.
- Nearest first inside each group. Without a location, sorted by area.
- Today only: morning activities fold under "היה מוקדם יותר היום" after 13:00, and afternoon ones after 20:00.

### Activity Card
- A short title, without the time of day and age repeated in it.
- Place, distance and age. Online activities show "בזום" instead of a distance.
- "שעה מדויקת והרשמה" opens the activity's official link. The guide has no clock times, so the app does not show any.
- "ניווט" opens a map app.
- "שיתוף" sends the activity's name, date, place and link.

### Map
- One marker per place, for the same day and filters as the list.
- Tapping a marker shows that place's activities on that day.
- Phone: one button switches between list and map. Computer: side by side.

### Sharing
The day, filters and view are stored in the URL. The child's birth month and the parent's location are never part of a link.

### Footer
States that this is not an official site, links to the official page, and shows when the data was last updated.

## Data

There is no server and no database. A scheduled job reads the official guides and writes one data file, and the website reads that file.

- The job runs daily, but only does something in the last 7 days of a month, or when no guide covers today (a late guide).
- A new guide's activities are added next to the current ones.
- The month's guides (one per age group) appear as one list, without duplicates.
- Activities from past months are removed from the file.
- If anything fails, the last good file stays in place and the project owner gets an email.
- The job can also be started by hand.

## Success

Give 3–5 parents the link with no explanation and ask them to find something for their child tomorrow. It passes if most do it in under 30 seconds without help.

## Technology

Website:
- Next.js, exported as static files
- React
- TypeScript
- Material UI
- Leaflet

Data job:
- Python
- BeautifulSoup
- GitHub Actions

Hosting:
- GitHub Pages
