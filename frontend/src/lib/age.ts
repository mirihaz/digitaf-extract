import type { Activity } from "@/types";

/** The child's birth month, as "YYYY-MM". */
export type BirthMonth = string;

export function isBirthMonth(value: string | null): value is BirthMonth {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** The child's age in whole months on the day of the activity. */
export function ageInMonths(birth: BirthMonth, onDate: string): number {
  const [birthYear, birthMonth] = birth.split("-").map(Number);
  const [year, month] = onDate.split("-").map(Number);
  return Math.max(0, (year - birthYear) * 12 + month - birthMonth);
}

export function ageText(months: number): string {
  if (months === 0) return "פחות מחודש";
  if (months === 1) return "חודש";
  if (months === 2) return "חודשיים";
  if (months < 24) return `${months} חודשים`;
  const years = Math.floor(months / 6) / 2;
  return `גיל ${years}`;
}

export function statesAge(activity: Pick<Activity, "ageMin" | "ageMax">): boolean {
  return activity.ageMin !== null || activity.ageMax !== null;
}

export function fitsAge(activity: Pick<Activity, "ageMin" | "ageMax">, months: number): boolean {
  return months >= (activity.ageMin ?? 0) && months <= (activity.ageMax ?? Infinity);
}
