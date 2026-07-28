"use client";

import { Card, CardActionArea, CardContent, Chip, Stack, Typography } from "@mui/material";
import { OFFICIAL_DIGITAF_URL } from "@/lib/api";
import type { Event } from "@/types";

const TIME_OF_DAY_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

interface ActivityCardProps {
  event: Event;
}

export default function ActivityCard({ event }: ActivityCardProps) {
  const href = event.registration_url ?? OFFICIAL_DIGITAF_URL;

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
            <Typography variant="subtitle1" fontWeight={600}>
              {event.title}
            </Typography>
            {event.start_time && (
              <Typography variant="body2" color="text.secondary" whiteSpace="nowrap">
                {event.start_time.slice(0, 5)}
              </Typography>
            )}
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {event.location.name}
            {event.location.area ? ` · ${event.location.area}` : ""}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            {event.time_of_day && (
              <Chip size="small" label={TIME_OF_DAY_LABELS[event.time_of_day] ?? event.time_of_day} />
            )}
            {event.age_label && <Chip size="small" label={event.age_label} variant="outlined" />}
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
