"use client";

import { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import type { BirthMonth } from "@/lib/age";

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => format(new Date(2024, i, 1), "LLLL", { locale: he }));
const YEARS_BACK = 5;

interface AgeDialogProps {
  birth: BirthMonth | null;
  today: string;
  onSave: (birth: BirthMonth | null) => void;
  onClose: () => void;
}

export default function AgeDialog({ birth, today, onSave, onClose }: AgeDialogProps) {
  const [year, setYear] = useState(birth?.slice(0, 4) ?? "");
  const [month, setMonth] = useState(birth?.slice(5) ?? "");
  const currentYear = Number(today.slice(0, 4));
  const value = `${year}-${month}`;
  const inFuture = Boolean(year && month) && value > today.slice(0, 7);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="age-title">
      <DialogTitle id="age-title">מתי נולד הילד או הילדה?</DialogTitle>
      <DialogContent>
        <Stack direction="row" spacing={1.5} sx={{ pt: 1 }}>
          <TextField select fullWidth label="חודש" value={month} onChange={(e) => setMonth(e.target.value)}>
            {MONTH_NAMES.map((name, i) => (
              <MenuItem key={name} value={String(i + 1).padStart(2, "0")}>
                {name}
              </MenuItem>
            ))}
          </TextField>
          <TextField select fullWidth label="שנה" value={year} onChange={(e) => setYear(e.target.value)}>
            {Array.from({ length: YEARS_BACK + 1 }, (_, i) => String(currentYear - i)).map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        <Typography
          variant="body2"
          color={inFuture ? "error" : "text.secondary"}
          sx={{ mt: 1.5 }}
          role={inFuture ? "alert" : undefined}
        >
          {inFuture ? "החודש הזה עוד לא הגיע." : "נשמר רק בטלפון שלך. הגיל מתעדכן לבד."}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {birth && (
          <Button
            onClick={() => {
              onSave(null);
              onClose();
            }}
          >
            הצגת כל הגילים
          </Button>
        )}
        <Button
          variant="contained"
          disabled={!year || !month || inFuture}
          onClick={() => {
            onSave(value);
            onClose();
          }}
        >
          שמירה
        </Button>
      </DialogActions>
    </Dialog>
  );
}
