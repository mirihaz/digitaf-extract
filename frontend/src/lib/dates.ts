import { addDays, format, parseISO } from "date-fns";
import { he } from "date-fns/locale";
import type { TimeOfDay } from "@/types";

export const WEEK_STARTS_ON = 0; // Sunday, matching the Israeli week.

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: "בוקר",
  afternoon: "צהריים",
  evening: "ערב",
};

/** Today's date and hour in Tel Aviv, wherever the phone's clock is set to. */
export function nowInTelAviv(now = new Date()): { today: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { today: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

export function toIso(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function isIsoDate(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseISO(value).getTime());
}

export function plusDays(iso: string, days: number): string {
  return toIso(addDays(parseISO(iso), days));
}

/** "היום", "מחר", or the weekday name. */
export function dayName(iso: string, today: string): string {
  if (iso === today) return "היום";
  if (iso === plusDays(today, 1)) return "מחר";
  return format(parseISO(iso), "EEEE", { locale: he }).replace("יום ", "");
}

/** "יום שלישי, 5 בינואר" */
export function longDate(iso: string): string {
  return format(parseISO(iso), "EEEE, d בMMMM", { locale: he });
}

/** Without exact times, a part of the day counts as over at a fixed hour (PRD). */
export function isOver(time: TimeOfDay | null, date: string, now: { today: string; hour: number }): boolean {
  if (date !== now.today) return date < now.today;
  return (time === "morning" && now.hour >= 13) || (time === "afternoon" && now.hour >= 20);
}
