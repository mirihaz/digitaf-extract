import { OFFICIAL_DIGITAF_URL } from "@/lib/activities";
import { longDate, TIME_LABELS } from "@/lib/dates";
import type { LocatedActivity } from "@/types";

/** Only the activity itself: never the child's age or the parent's location. */
export function shareText(activity: LocatedActivity): string {
  const when = [longDate(activity.date), activity.time && TIME_LABELS[activity.time]].filter(Boolean).join(", ");
  return [activity.title, when, activity.online ? "בזום" : activity.place.name, activity.url ?? OFFICIAL_DIGITAF_URL].join(
    "\n"
  );
}

export async function shareActivity(activity: LocatedActivity): Promise<void> {
  const text = shareText(activity);
  if (navigator.share) {
    try {
      await navigator.share({ text });
    } catch {
      // The parent closed the share menu.
    }
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

/** Null when the guide names no address, for example for tours around the city. */
export function navigationUrl(activity: LocatedActivity): string | null {
  if (activity.online || (activity.place.lat === null && !/\d/.test(activity.place.name))) return null;
  const destination = encodeURIComponent(`${activity.place.name}, תל אביב`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
