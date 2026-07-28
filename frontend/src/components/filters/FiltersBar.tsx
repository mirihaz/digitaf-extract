"use client";

import { MenuItem, Stack, TextField } from "@mui/material";
import { useLocations } from "@/lib/hooks";
import type { TimeOfDay } from "@/types";

const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

export interface FiltersValue {
  area?: string;
  locationId?: number;
  ageMonths?: number;
  timeOfDay?: TimeOfDay;
}

interface FiltersBarProps {
  value: FiltersValue;
  onChange: (value: FiltersValue) => void;
}

export default function FiltersBar({ value, onChange }: FiltersBarProps) {
  const { data: locations = [] } = useLocations();

  const areas = Array.from(new Set(locations.map((l) => l.area).filter((a): a is string => Boolean(a)))).sort();

  const locationsInArea = value.area ? locations.filter((l) => l.area === value.area) : locations;

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
      <TextField
        select
        label="Area"
        size="small"
        sx={{ minWidth: 160 }}
        value={value.area ?? ""}
        onChange={(e) => onChange({ ...value, area: e.target.value || undefined, locationId: undefined })}
      >
        <MenuItem value="">All areas</MenuItem>
        {areas.map((area) => (
          <MenuItem key={area} value={area}>
            {area}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        label="Location"
        size="small"
        sx={{ minWidth: 220 }}
        value={value.locationId ?? ""}
        onChange={(e) => onChange({ ...value, locationId: e.target.value ? Number(e.target.value) : undefined })}
      >
        <MenuItem value="">All locations</MenuItem>
        {locationsInArea.map((location) => (
          <MenuItem key={location.id} value={location.id}>
            {location.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        label="Age (months)"
        type="number"
        size="small"
        sx={{ minWidth: 140 }}
        value={value.ageMonths ?? ""}
        onChange={(e) => onChange({ ...value, ageMonths: e.target.value ? Number(e.target.value) : undefined })}
        inputProps={{ min: 0, max: 60 }}
      />

      <TextField
        select
        label="Time of day"
        size="small"
        sx={{ minWidth: 160 }}
        value={value.timeOfDay ?? ""}
        onChange={(e) => onChange({ ...value, timeOfDay: (e.target.value as TimeOfDay) || undefined })}
      >
        <MenuItem value="">Any time</MenuItem>
        {(Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]).map((tod) => (
          <MenuItem key={tod} value={tod}>
            {TIME_OF_DAY_LABELS[tod]}
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}
