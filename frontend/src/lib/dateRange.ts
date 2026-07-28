import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import type { CalendarView } from "@/types";

const WEEK_STARTS_ON = 0; // Sunday, matching the Israeli week.

export function getViewRange(view: CalendarView, selectedDate: Date): { from: string; to: string } {
  if (view === "day") {
    const iso = format(selectedDate, "yyyy-MM-dd");
    return { from: iso, to: iso };
  }
  if (view === "week") {
    return {
      from: format(startOfWeek(selectedDate, { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd"),
      to: format(endOfWeek(selectedDate, { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd"),
    };
  }
  return {
    from: format(startOfWeek(startOfMonth(selectedDate), { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd"),
    to: format(endOfWeek(endOfMonth(selectedDate), { weekStartsOn: WEEK_STARTS_ON }), "yyyy-MM-dd"),
  };
}

export { WEEK_STARTS_ON };
