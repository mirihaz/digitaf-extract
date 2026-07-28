import type { Event, EventFilters, Location } from "@/types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// The general DigiTaf events guide, used as a fallback when an event has no
// specific registration link of its own.
export const OFFICIAL_DIGITAF_URL =
  "https://www.tel-aviv.gov.il/Visitors/Events/Pages/DigitafEvents.aspx?AudID=7&Iccid=253,263";

async function getJson<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const res = await fetch(`${API_URL}${path}?${search.toString()}`);
  if (!res.ok) {
    throw new Error(`Request to ${path} failed with ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchEvents(filters: EventFilters): Promise<Event[]> {
  return getJson<Event[]>("/api/events", {
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    area: filters.area,
    location_id: filters.locationId,
    age_months: filters.ageMonths,
    time_of_day: filters.timeOfDay,
  });
}

export function fetchLocations(): Promise<Location[]> {
  return getJson<Location[]>("/api/locations", {});
}
