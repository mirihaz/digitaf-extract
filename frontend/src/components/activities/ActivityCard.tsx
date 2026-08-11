"use client";

import { Card, CardActionArea, CardContent, Chip, Stack, Typography } from "@mui/material";
import { OFFICIAL_DIGITAF_URL } from "@/lib/api";
import { accents, ageAccent, timeOfDayAccent } from "@/lib/colors";
import type { Event } from "@/types";

const TIME_OF_DAY_LABELS: Record<string, string> = {
  morning: "בוקר",
  afternoon: "צהריים",
  evening: "ערב",
};

interface ActivityCardProps {
  event: Event;
}

export default function ActivityCard({ event }: ActivityCardProps) {
  const href = event.registration_url ?? OFFICIAL_DIGITAF_URL;
  const timeAccent = event.time_of_day ? accents[timeOfDayAccent[event.time_of_day] ?? "sand"] : undefined;
  const ageAccentColors = accents[ageAccent];

  return (
    <Card variant="outlined">
      <CardActionArea
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        sx={{ p: 2 }}
      >
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ textAlign: "right" }}>
              {event.title}
            </Typography>
            {event.start_time && (
              <Typography variant="body2" color="text.secondary" whiteSpace="nowrap">
                {event.start_time.slice(0, 5)}
              </Typography>
            )}
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, textAlign: "right" }}>
            {event.location.name}
            {event.location.area ? ` · ${event.location.area}` : ""}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            {event.time_of_day && timeAccent && (
              <Chip
                size="small"
                label={TIME_OF_DAY_LABELS[event.time_of_day] ?? event.time_of_day}
                sx={{ bgcolor: timeAccent.soft, color: timeAccent.text }}
              />
            )}
            {event.age_label && (
              <Chip
                size="small"
                label={event.age_label}
                variant="outlined"
                sx={{ borderColor: ageAccentColors.main, color: ageAccentColors.text }}
              />
            )}
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
