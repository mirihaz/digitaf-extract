"use client";

import { useEffect, useRef } from "react";
import { Box, ButtonBase, IconButton, Typography } from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { format, parseISO } from "date-fns";
import { dayName, longDate } from "@/lib/dates";

interface DayRowProps {
  days: string[];
  daysWithActivities: Set<string>;
  selected: string;
  today: string;
  onSelect: (day: string) => void;
  onOpenCalendar: () => void;
}

export default function DayRow({ days, daysWithActivities, selected, today, onSelect, onOpenCalendar }: DayRowProps) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [selected]);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Box
        component="nav"
        aria-label="ימים"
        sx={{ display: "flex", gap: 0.75, overflowX: "auto", flex: 1, py: 0.5, scrollbarWidth: "none" }}
      >
        {days.map((day) => {
          const isSelected = day === selected;
          const hasActivities = daysWithActivities.has(day);
          return (
            <ButtonBase
              key={day}
              ref={isSelected ? selectedRef : undefined}
              onClick={() => onSelect(day)}
              aria-current={isSelected ? "date" : undefined}
              aria-label={`${longDate(day)}${hasActivities ? "" : ", אין פעילויות"}`}
              sx={{
                flexShrink: 0,
                minWidth: 58,
                height: 60,
                px: 1,
                borderRadius: 3,
                flexDirection: "column",
                border: "1px solid",
                borderColor: isSelected ? "primary.main" : "divider",
                bgcolor: isSelected ? "primary.main" : "background.paper",
                color: isSelected ? "primary.contrastText" : hasActivities ? "text.primary" : "text.disabled",
                "&:focus-visible": { outline: "3px solid", outlineColor: "secondary.main" },
              }}
            >
              <Typography component="span" sx={{ fontSize: 13, lineHeight: 1.3 }}>
                {dayName(day, today)}
              </Typography>
              <Typography component="span" sx={{ fontSize: 19, fontWeight: 600, lineHeight: 1.2 }}>
                {format(parseISO(day), "d")}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
      <IconButton onClick={onOpenCalendar} aria-label="לוח חודשי" sx={{ width: 48, height: 48, color: "primary.main" }}>
        <CalendarMonthIcon />
      </IconButton>
    </Box>
  );
}
