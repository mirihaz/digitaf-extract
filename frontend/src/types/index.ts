// Types mirroring backend Pydantic schemas (EventOut, LocationOut).

export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface Location {
  id: number;
  name: string;
  area: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Event {
  id: number;
  title: string;
  description: string | null;
  event_date: string; // YYYY-MM-DD
  start_time: string | null; // HH:MM:SS
  time_of_day: TimeOfDay | null;
  age_label: string | null;
  age_min_months: number | null;
  age_max_months: number | null;
  registration_url: string | null;
  location: Location;
}

export interface EventFilters {
  dateFrom: string;
  dateTo?: string;
  area?: string;
  locationId?: number;
  ageMonths?: number;
  timeOfDay?: TimeOfDay;
}

export type CalendarView = "month" | "week" | "day";
