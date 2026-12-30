"use client";

import { useState } from "react";
import { Box, ButtonBase, Dialog, DialogContent, IconButton, Stack, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { he } from "date-fns/locale";
import { longDate, toIso, WEEK_STARTS_ON } from "@/lib/dates";

const DAY_LETTERS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

interface MonthDialogProps {
  daysWithActivities: Set<string>;
  selected: string;
  today: string;
  onSelect: (day: string) => void;
  onClose: () => void;
}

export default function MonthDialog({ daysWithActivities, selected, today, onSelect, onClose }: MonthDialogProps) {
  const [month, setMonth] = useState(() => startOfMonth(parseISO(selected)));
  const days = eachDayOfInterval({
    start: startOfWeek(month, { weekStartsOn: WEEK_STARTS_ON }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: WEEK_STARTS_ON }),
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-label="לוח חודשי">
      <DialogContent sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <IconButton
            onClick={() => setMonth(addMonths(month, -1))}
            disabled={isSameMonth(month, parseISO(today))}
            aria-label="החודש הקודם"
          >
            <ChevronRightIcon />
          </IconButton>
          <Typography variant="h6">{format(month, "MMMM yyyy", { locale: he })}</Typography>
          <IconButton onClick={() => setMonth(addMonths(month, 1))} aria-label="החודש הבא">
            <ChevronLeftIcon />
          </IconButton>
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, textAlign: "center" }}>
          {DAY_LETTERS.map((letter) => (
            <Typography key={letter} variant="caption" color="text.secondary">
              {letter}
            </Typography>
          ))}
          {days.map((date) => {
            const day = toIso(date);
            if (!isSameMonth(date, month)) return <span key={day} />;
            const isSelected = day === selected;
            const hasActivities = day >= today && daysWithActivities.has(day);
            return (
              <ButtonBase
                key={day}
                disabled={day < today}
                onClick={() => {
                  onSelect(day);
                  onClose();
                }}
                aria-current={isSelected ? "date" : undefined}
                aria-label={`${longDate(day)}${day < today || hasActivities ? "" : ", אין פעילויות"}`}
                sx={{
                  height: 46,
                  borderRadius: 2,
                  flexDirection: "column",
                  bgcolor: isSelected ? "primary.main" : "transparent",
                  color: isSelected ? "primary.contrastText" : hasActivities ? "text.primary" : "text.disabled",
                  "&:focus-visible": { outline: "3px solid", outlineColor: "secondary.main" },
                }}
              >
                {format(date, "d")}
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    mt: 0.25,
                    borderRadius: "50%",
                    bgcolor: hasActivities ? (isSelected ? "primary.contrastText" : "secondary.main") : "transparent",
                  }}
                />
              </ButtonBase>
            );
          })}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
