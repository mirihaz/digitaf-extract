import assert from "node:assert/strict";
import test from "node:test";
import { dayRow, daySections, distanceText, isPublished, locate, matching, nextDayWithActivities } from "@/lib/activities";
import { ageInMonths, ageText } from "@/lib/age";
import { dayName, nowInTelAviv } from "@/lib/dates";
import { navigationUrl, shareText } from "@/lib/share";
import type { ActivitiesFile, Activity } from "@/types";

const activity = (id: string, overrides: Partial<Activity> = {}): Activity => ({
  id,
  place: "קרוב, רחוב 1",
  date: "2026-12-29",
  time: "afternoon",
  title: id,
  details: null,
  online: false,
  ageLabel: null,
  ageMin: 12,
  ageMax: 36,
  url: "https://example.org/" + id,
  ...overrides,
});

const file = (...activities: Activity[]): ActivitiesFile => ({
  updatedAt: "2026-12-29",
  guides: [{ id: 1, title: "דצמבר", start: "2026-11-25", end: "2026-12-31" }],
  places: [
    { name: "קרוב, רחוב 1", area: "דרום", lat: 32.05, lng: 34.77 },
    { name: "רחוק, רחוב 2", area: "צפון", lat: 32.12, lng: 34.8 },
    { name: "זום", area: null, lat: null, lng: null },
  ],
  activities,
});

const me = { lat: 32.051, lng: 34.771 };
const noon = { today: "2026-12-29", hour: 12 };
const noFilters = { times: [], areas: [] };
const ids = (list: { id: string }[]) => list.map((a) => a.id);

test("only activities for the child's age, plus those that state none", () => {
  const all = locate(
    file(activity("walkers"), activity("babies", { ageMin: 0, ageMax: 8 }), activity("parents", { ageMin: null, ageMax: null })),
    null
  );
  assert.deepEqual(ids(matching(all, noFilters, "2026-09")), ["babies", "parents"]);
  assert.deepEqual(ids(matching(all, noFilters, "2025-01")), ["walkers", "parents"]);
  assert.equal(matching(all, noFilters, null).length, 3);
});

test("activities with no stated age come after the matching ones", () => {
  const all = locate(file(activity("parents", { ageMin: null, ageMax: null }), activity("walkers")), null);
  const sections = daySections(all, "2025-01", noon);
  assert.deepEqual(sections.byTime.map((g) => ids(g.activities)), [["walkers"]]);
  assert.deepEqual(ids(sections.noAge), ["parents"]);
});

test("nearest first with a location, by area without one, online last", () => {
  const data = file(activity("zoom", { place: "זום", online: true }), activity("near"), activity("far", { place: "רחוק, רחוב 2" }));
  const order = (from: typeof me | null) => ids(daySections(locate(data, from), null, noon).byTime[0].activities);
  assert.deepEqual(order(me), ["near", "far", "zoom"]);
  assert.deepEqual(order(null), ["far", "near", "zoom"]);
});

test("mornings fold after 13:00 and afternoons after 20:00, today only", () => {
  const all = locate(file(activity("m", { time: "morning" }), activity("a"), activity("e", { time: "evening" })), null);
  const over = (hour: number, today = "2026-12-29") => ids(daySections(all, null, { today, hour }).over);
  assert.deepEqual(over(12), []);
  assert.deepEqual(over(13), ["m"]);
  assert.deepEqual(over(20), ["m", "a"]);
  assert.deepEqual(over(23, "2026-12-28"), []);
});

test("opens on the next day once today is over", () => {
  const all = locate(file(activity("today", { time: "morning" }), activity("later", { date: "2026-12-31" })), null);
  assert.equal(nextDayWithActivities(all, "2026-12-29", noon), "2026-12-29");
  assert.equal(nextDayWithActivities(all, "2026-12-29", { ...noon, hour: 14 }), "2026-12-31");
});

test("days after the last guide are not published yet", () => {
  const data = file(activity("a"));
  assert.equal(isPublished(data, "2026-12-31"), true);
  assert.equal(isPublished(data, "2027-01-01"), false);
  assert.equal(dayRow(data, "2026-12-29").length, 7);
});

test("filters combine time and area", () => {
  const all = locate(file(activity("a"), activity("b", { place: "רחוק, רחוב 2" }), activity("c", { time: "morning" })), null);
  assert.deepEqual(ids(matching(all, { times: ["afternoon"], areas: ["דרום"] }, null)), ["a"]);
  assert.deepEqual(ids(matching(all, { times: ["afternoon"], areas: ["דרום", "צפון"] }, null)), ["a", "b"]);
});

test("ages, distances and days read naturally", () => {
  assert.equal(ageInMonths("2025-06", "2026-12-29"), 18);
  assert.deepEqual([0, 1, 2, 18, 24, 31].map(ageText), ["פחות מחודש", "חודש", "חודשיים", "18 חודשים", "גיל 2", "גיל 2.5"]);
  assert.deepEqual([0.01, 0.62, 0.97, 3.14].map(distanceText), ["50 מ׳", "600 מ׳", "1.0 ק״מ", "3.1 ק״מ"]);
  assert.deepEqual(["2026-12-29", "2026-12-30", "2026-12-31"].map((d) => dayName(d, "2026-12-29")), ["היום", "מחר", "חמישי"]);
  assert.deepEqual(nowInTelAviv(new Date("2026-12-28T22:30:00Z")), { today: "2026-12-29", hour: 0 });
});

test("sharing sends the activity only, and online ones have no navigation", () => {
  const [near, zoom] = locate(file(activity("near"), activity("zoom", { place: "זום", online: true })), me);
  assert.equal(shareText(near), "near\nיום שלישי, 29 בדצמבר, צהריים\nקרוב, רחוב 1\nhttps://example.org/near");
  assert.ok(navigationUrl(near));
  assert.equal(navigationUrl(zoom), null);
});
