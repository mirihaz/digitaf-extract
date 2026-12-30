"use client";

import { Box, Button, CircularProgress, Typography } from "@mui/material";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import { AREAS, TIMES, type Filters } from "@/lib/activities";
import { TIME_LABELS } from "@/lib/dates";
import type { LocationStatus } from "@/lib/hooks";

interface FilterButtonsProps {
  filters: Filters;
  locationStatus: LocationStatus;
  onChange: (filters: Filters) => void;
  onToggleNearMe: () => void;
}

function Toggle({
  on,
  onClick,
  icon,
  children,
}: {
  on: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Button
      size="small"
      variant={on ? "contained" : "outlined"}
      aria-pressed={on}
      onClick={onClick}
      startIcon={icon}
      disableElevation
      sx={{ minWidth: 0, minHeight: 40, px: 1.75, bgcolor: on ? undefined : "background.paper" }}
    >
      {children}
    </Button>
  );
}

function toggled<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((other) => other !== item) : [...list, item];
}

export default function FilterButtons({ filters, locationStatus, onChange, onToggleNearMe }: FilterButtonsProps) {
  return (
    <Box>
      <Box role="group" aria-label="סינון" sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        <Toggle
          on={locationStatus === "on"}
          onClick={onToggleNearMe}
          icon={locationStatus === "loading" ? <CircularProgress size={16} /> : <MyLocationIcon />}
        >
          קרוב אליי
        </Toggle>
        {TIMES.map((time) => (
          <Toggle
            key={time}
            on={filters.times.includes(time)}
            onClick={() => onChange({ ...filters, times: toggled(filters.times, time) })}
          >
            {TIME_LABELS[time]}
          </Toggle>
        ))}
        {AREAS.map((area) => (
          <Toggle
            key={area}
            on={filters.areas.includes(area)}
            onClick={() => onChange({ ...filters, areas: toggled(filters.areas, area) })}
          >
            {area}
          </Toggle>
        ))}
      </Box>
      {locationStatus === "failed" && (
        <Typography variant="body2" role="status" sx={{ mt: 1 }}>
          לא קיבלנו מיקום מהטלפון. אפשר לבחור אזור במקום.
        </Typography>
      )}
    </Box>
  );
}
