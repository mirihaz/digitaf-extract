"use client";

import { Stack, Typography } from "@mui/material";
import ActivityCard from "@/components/activities/ActivityCard";
import type { Event } from "@/types";

interface ActivityListProps {
  events: Event[];
  isLoading: boolean;
}

export default function ActivityList({ events, isLoading }: ActivityListProps) {
  if (isLoading) {
    return <Typography color="text.secondary">Loading activities…</Typography>;
  }

  if (events.length === 0) {
    return <Typography color="text.secondary">No activities match your filters for this day.</Typography>;
  }

  const sorted = [...events].sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));

  return (
    <Stack spacing={1.5}>
      {sorted.map((event) => (
        <ActivityCard key={event.id} event={event} />
      ))}
    </Stack>
  );
}
