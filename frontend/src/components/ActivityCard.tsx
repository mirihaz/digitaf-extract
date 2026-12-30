"use client";

import { Button, Card, Chip, IconButton, Stack, Typography } from "@mui/material";
import DirectionsIcon from "@mui/icons-material/Directions";
import ShareIcon from "@mui/icons-material/Share";
import { distanceText, OFFICIAL_DIGITAF_URL } from "@/lib/activities";
import { TIME_LABELS } from "@/lib/dates";
import { navigationUrl, shareActivity } from "@/lib/share";
import type { LocatedActivity } from "@/types";

interface ActivityCardProps {
  activity: LocatedActivity;
  /** For sections that mix parts of the day. */
  showTime?: boolean;
}

export default function ActivityCard({ activity, showTime = false }: ActivityCardProps) {
  const navigation = navigationUrl(activity);
  const closeness = activity.online
    ? "בזום"
    : activity.distanceKm !== null
      ? distanceText(activity.distanceKm)
      : activity.place.area;

  return (
    <Card component="article" variant="outlined" sx={{ p: 2 }}>
      <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.35 }}>
        {activity.title}
      </Typography>
      {activity.details && <Typography variant="body2">{activity.details}</Typography>}

      {!activity.online && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {activity.place.name}
        </Typography>
      )}

      <Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.75} sx={{ mt: 1 }}>
        {showTime && activity.time && <Chip size="small" label={TIME_LABELS[activity.time]} />}
        {closeness && <Chip size="small" label={closeness} color="secondary" />}
        {activity.ageLabel && <Chip size="small" variant="outlined" label={activity.ageLabel} />}
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }}>
        <Button
          variant="contained"
          disableElevation
          href={activity.url ?? OFFICIAL_DIGITAF_URL}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ flex: 1, minHeight: 44, px: 1, whiteSpace: "nowrap" }}
        >
          שעה מדויקת והרשמה
        </Button>
        {navigation && (
          <Button
            variant="outlined"
            href={navigation}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<DirectionsIcon />}
            sx={{ minHeight: 44, px: 1.5 }}
          >
            ניווט
          </Button>
        )}
        <IconButton
          onClick={() => shareActivity(activity)}
          aria-label={`שיתוף: ${activity.title}`}
          sx={{ width: 44, height: 44, color: "primary.main" }}
        >
          <ShareIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Card>
  );
}
