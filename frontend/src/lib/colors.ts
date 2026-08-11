// The four muted "paper planner" accents, shared across chips, calendar dots,
// and the map so the same hue always means the same thing.
export const accents = {
  dustyBlue: { main: "#7C9DAE", soft: "#E4EDF1", text: "#3D5A68" },
  sage: { main: "#8FA579", soft: "#EAEEE2", text: "#4C5B3E" },
  blush: { main: "#D99B9B", soft: "#F6E7E6", text: "#8A4A4A" },
  sand: { main: "#D2A24C", soft: "#F5EAD4", text: "#7A5A22" },
} as const;

export type AccentName = keyof typeof accents;

export const timeOfDayAccent: Record<string, AccentName> = {
  morning: "sand",
  afternoon: "dustyBlue",
  evening: "blush",
};

export const ageAccent: AccentName = "sage";
