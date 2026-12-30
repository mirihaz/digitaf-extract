"use client";

import { Accordion, AccordionDetails, AccordionSummary, Box, Stack, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ActivityCard from "@/components/ActivityCard";
import type { DaySections } from "@/lib/activities";
import { TIME_LABELS } from "@/lib/dates";
import type { LocatedActivity } from "@/types";

function Section({ title, activities, showTime }: { title: string; activities: LocatedActivity[]; showTime?: boolean }) {
  return (
    <Box component="section" aria-label={title}>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Stack spacing={1.25}>
        {activities.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} showTime={showTime} />
        ))}
      </Stack>
    </Box>
  );
}

export default function ActivityList({ sections }: { sections: DaySections }) {
  return (
    <Stack spacing={3}>
      {sections.byTime.map(({ time, activities }) => (
        <Section key={time ?? "none"} title={time ? TIME_LABELS[time] : "לא צוינה שעה"} activities={activities} />
      ))}
      {sections.noAge.length > 0 && <Section title="לא צוין גיל" activities={sections.noAge} showTime />}
      {sections.over.length > 0 && (
        <Accordion variant="outlined" disableGutters sx={{ borderRadius: 3, "&::before": { display: "none" } }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            היה מוקדם יותר היום ({sections.over.length})
          </AccordionSummary>
          <AccordionDetails sx={{ px: 1 }}>
            <Stack spacing={1.25}>
              {sections.over.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} showTime />
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}
    </Stack>
  );
}
