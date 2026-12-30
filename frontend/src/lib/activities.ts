import { ageInMonths, fitsAge, statesAge, type BirthMonth } from "@/lib/age";
import { isOver, plusDays } from "@/lib/dates";
import type { ActivitiesFile, Coordinates, LocatedActivity, TimeOfDay } from "@/types";

export const OFFICIAL_DIGITAF_URL =
  "https://www.tel-aviv.gov.il/Visitors/Events/Pages/DigitafEvents.aspx?AudID=7&Iccid=253,263";

export const TIMES: TimeOfDay[] = ["morning", "afternoon", "evening"];
export const AREAS = ["צפון", "מרכז", "דרום", "יפו"];

export interface Filters {
  times: TimeOfDay[];
  areas: string[];
}

function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function distanceText(km: number): string {
  if (km < 0.95) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} מ׳`;
  return `${km.toFixed(1)} ק״מ`;
}

/** Joins each activity to its place, and to its distance from the parent. */
export function locate(data: ActivitiesFile, from: Coordinates | null): LocatedActivity[] {
  const places = new Map(data.places.map((place) => [place.name, place]));
  return data.activities.map((activity) => {
    const place = places.get(activity.place) ?? { name: activity.place, area: null, lat: null, lng: null };
    const measurable = from && !activity.online && place.lat !== null && place.lng !== null;
    return {
      ...activity,
      place,
      distanceKm: measurable ? distanceKm(from, { lat: place.lat!, lng: place.lng! }) : null,
    };
  });
}

/** Everything that passes the filters and isn't for a different age. */
export function matching(
  activities: LocatedActivity[],
  filters: Filters,
  birth: BirthMonth | null
): LocatedActivity[] {
  return activities.filter(
    (activity) =>
      (filters.times.length === 0 || (activity.time !== null && filters.times.includes(activity.time))) &&
      (filters.areas.length === 0 || (activity.place.area !== null && filters.areas.includes(activity.place.area))) &&
      (birth === null || !statesAge(activity) || fitsAge(activity, ageInMonths(birth, activity.date)))
  );
}

const areaRank = (area: string | null) => (area === null ? AREAS.length : AREAS.indexOf(area));
const timeRank = (time: TimeOfDay | null) => (time === null ? TIMES.length : TIMES.indexOf(time));

/** Nearest first. Activities without a distance follow, by area. */
function byCloseness(a: LocatedActivity, b: LocatedActivity): number {
  if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
  if (a.distanceKm !== null) return -1;
  if (b.distanceKm !== null) return 1;
  return areaRank(a.place.area) - areaRank(b.place.area) || a.place.name.localeCompare(b.place.name, "he");
}

const byTimeThenCloseness = (a: LocatedActivity, b: LocatedActivity) =>
  timeRank(a.time) - timeRank(b.time) || byCloseness(a, b);

export interface DaySections {
  byTime: { time: TimeOfDay | null; activities: LocatedActivity[] }[];
  noAge: LocatedActivity[];
  over: LocatedActivity[];
}

/** Splits one day's matching activities into the sections the list shows. */
export function daySections(
  dayActivities: LocatedActivity[],
  birth: BirthMonth | null,
  now: { today: string; hour: number }
): DaySections {
  const over = dayActivities.filter((a) => isOver(a.time, a.date, now)).sort(byTimeThenCloseness);
  const ahead = dayActivities.filter((a) => !isOver(a.time, a.date, now));
  // Without a child's age there is nothing to separate.
  const main = birth === null ? ahead : ahead.filter(statesAge);
  return {
    byTime: [...TIMES, null]
      .map((time) => ({ time, activities: main.filter((a) => a.time === time).sort(byCloseness) }))
      .filter((group) => group.activities.length > 0),
    noAge: birth === null ? [] : ahead.filter((a) => !statesAge(a)).sort(byTimeThenCloseness),
    over,
  };
}

/** The first day from `from` on that still has something ahead. */
export function nextDayWithActivities(
  activities: LocatedActivity[],
  from: string,
  now: { today: string; hour: number }
): string | null {
  return activities.reduce<string | null>(
    (first, a) =>
      a.date >= from && !isOver(a.time, a.date, now) && (first === null || a.date < first) ? a.date : first,
    null
  );
}

/** Days for the row on top: from today to the end of the guide, and at least a week. */
export function dayRow(data: ActivitiesFile, today: string): string[] {
  const lastDay = data.activities.reduce((last, a) => (a.date > last ? a.date : last), plusDays(today, 6));
  const days: string[] = [];
  for (let day = today; day <= lastDay; day = plusDays(day, 1)) days.push(day);
  return days;
}

export function isPublished(data: ActivitiesFile, day: string): boolean {
  return data.guides.some((guide) => day <= guide.end) || data.activities.some((a) => a.date === day);
}
