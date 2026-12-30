// The shape of public/data/activities.json, written by parser/digitaf_parser/update.py.

export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface Place {
  name: string;
  area: string | null;
  lat: number | null;
  lng: number | null;
}

export interface Activity {
  id: string;
  place: string;
  date: string; // YYYY-MM-DD
  time: TimeOfDay | null;
  title: string;
  details: string | null;
  online: boolean;
  ageLabel: string | null;
  ageMin: number | null; // months
  ageMax: number | null; // months
  url: string | null;
}

export interface Guide {
  id: number;
  title: string;
  start: string;
  end: string;
}

export interface ActivitiesFile {
  updatedAt: string;
  guides: Guide[];
  places: Place[];
  activities: Activity[];
}

export interface Coordinates {
  lat: number;
  lng: number;
}

/** An activity with its place and, once the parent shares a location, its distance. */
export interface LocatedActivity extends Omit<Activity, "place"> {
  place: Place;
  distanceKm: number | null;
}
