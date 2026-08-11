"use client";

import { useMemo } from "react";
import {
  Box,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { he } from "date-fns/locale";
import type { CalendarView, Event } from "@/types";
import { WEEK_STARTS_ON } from "@/lib/dateRange";
import { accents } from "@/lib/colors";

interface ActivityCalendarProps {
  view: CalendarView;
  selectedDate: Date;
  events: Event[];
  onViewChange: (view: CalendarView) => void;
  onSelectDate: (date: Date) => void;
}

// Sunday-first, matching WEEK_STARTS_ON.
const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

function countsByDay(events: Event[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const event of events) {
    counts.set(event.event_date, (counts.get(event.event_date) ?? 0) + 1);
  }
  return counts;
}

export default function ActivityCalendar({
  view,
  selectedDate,
  events,
  onViewChange,
  onSelectDate,
}: ActivityCalendarProps) {
  const counts = useMemo(() => countsByDay(events), [events]);

  const days = useMemo(() => {
    if (view === "day") return [selectedDate];
    if (view === "week") {
      return eachDayOfInterval({
        start: startOfWeek(selectedDate, { weekStartsOn: WEEK_STARTS_ON }),
        end: endOfWeek(selectedDate, { weekStartsOn: WEEK_STARTS_ON }),
      });
    }
    return eachDayOfInterval({
      start: startOfWeek(startOfMonth(selectedDate), { weekStartsOn: WEEK_STARTS_ON }),
      end: endOfWeek(endOfMonth(selectedDate), { weekStartsOn: WEEK_STARTS_ON }),
    });
  }, [view, selectedDate]);

  function goPrev() {
    if (view === "day") onSelectDate(addDays(selectedDate, -1));
    else if (view === "week") onSelectDate(addWeeks(selectedDate, -1));
    else onSelectDate(addMonths(selectedDate, -1));
  }

  function goNext() {
    if (view === "day") onSelectDate(addDays(selectedDate, 1));
    else if (view === "week") onSelectDate(addWeeks(selectedDate, 1));
    else onSelectDate(addMonths(selectedDate, 1));
  }

  return (
    <Box
      sx={{
        mb: 3,
        p: 2,
        borderRadius: 3,
        bgcolor: "background.paper",
        border: "1px solid #E8DFD0",
        boxShadow: "0 2px 12px rgba(120,100,70,0.08)",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconButton onClick={goPrev} size="small" aria-label="הקודם">
            <ChevronRightIcon />
          </IconButton>
          <Typography variant="h6" sx={{ minWidth: 160, textAlign: "center" }}>
            {format(selectedDate, view === "day" ? "d בMMMM yyyy" : "MMMM yyyy", { locale: he })}
          </Typography>
          <IconButton onClick={goNext} size="small" aria-label="הבא">
            <ChevronLeftIcon />
          </IconButton>
        </Stack>

        <ToggleButtonGroup
          exclusive
          size="small"
          value={view}
          onChange={(_, next) => next && onViewChange(next)}
        >
          <ToggleButton value="month">חודש</ToggleButton>
          <ToggleButton value="week">שבוע</ToggleButton>
          <ToggleButton value="day">יום</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {view !== "day" && (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 0.5,
              mb: 0.5,
            }}
          >
            {DAY_NAMES.map((name) => (
              <Typography
                key={name}
                variant="caption"
                color="text.secondary"
                sx={{ textAlign: "center" }}
              >
                {name}
              </Typography>
            ))}
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 0.5,
            }}
          >
            {days.map((day) => {
              const iso = format(day, "yyyy-MM-dd");
              const count = counts.get(iso) ?? 0;
              const selected = isSameDay(day, selectedDate);
              const dimmed = view === "month" && !isSameMonth(day, selectedDate);

              return (
                <Box
                  key={iso}
                  onClick={() => onSelectDate(day)}
                  sx={{
                    cursor: "pointer",
                    borderRadius: 2,
                    p: 1,
                    textAlign: "center",
                    bgcolor: selected ? "primary.main" : "transparent",
                    color: selected ? "primary.contrastText" : dimmed ? "text.disabled" : "text.primary",
                    "&:hover": { bgcolor: selected ? "primary.main" : "action.hover" },
                  }}
                >
                  <Typography variant="body2">{format(day, "d")}</Typography>
                  {count > 0 && (
                    <Box
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        mx: "auto",
                        mt: 0.5,
                        bgcolor: selected ? "primary.contrastText" : accents.sand.main,
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Box>
        </>
      )}
    </Box>
  );
}
