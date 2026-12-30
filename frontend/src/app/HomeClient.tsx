"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Box, Button, Container, Link, Stack, Typography, useMediaQuery, type Theme } from "@mui/material";
import ChildCareIcon from "@mui/icons-material/ChildCare";
import ListIcon from "@mui/icons-material/FormatListBulleted";
import MapIcon from "@mui/icons-material/Map";

import ActivityList from "@/components/ActivityList";
import AgeDialog from "@/components/AgeDialog";
import DayRow from "@/components/DayRow";
import FilterButtons from "@/components/FilterButtons";
import MonthDialog from "@/components/MonthDialog";
import {
  AREAS,
  dayRow,
  daySections,
  isPublished,
  locate,
  matching,
  nextDayWithActivities,
  OFFICIAL_DIGITAF_URL,
  TIMES,
  type Filters,
} from "@/lib/activities";
import { ageInMonths, ageText } from "@/lib/age";
import { isIsoDate, isOver, longDate, nowInTelAviv, plusDays } from "@/lib/dates";
import { useActivitiesFile, useBirthMonth, useNearMe } from "@/lib/hooks";
import type { ActivitiesFile } from "@/types";

// Leaflet touches `window` at import time, so the map can only render client-side.
// The map's code can be gone if a new version was published while the page was open.
const ActivityMap = dynamic(() => import("@/components/ActivityMap").catch(() => MapUnavailable), { ssr: false });

const MapUnavailable = () => (
  <Stack spacing={1.5} alignItems="flex-start">
    <Typography>המפה לא נטענה.</Typography>
    <Button variant="contained" disableElevation onClick={() => window.location.reload()}>
      רענון הדף
    </Button>
  </Stack>
);

const OfficialLink = ({ children }: { children: React.ReactNode }) => (
  <Link href={OFFICIAL_DIGITAF_URL} target="_blank" rel="noopener noreferrer">
    {children}
  </Link>
);

export default function HomeClient() {
  const { data, isError, refetch } = useActivitiesFile();

  if (isError) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Typography sx={{ mb: 2 }}>לא הצלחנו לטעון את הפעילויות.</Typography>
        <Stack direction="row" spacing={2} alignItems="center">
          <Button variant="contained" onClick={() => refetch()}>
            ניסיון נוסף
          </Button>
          <OfficialLink>לאתר הרשמי</OfficialLink>
        </Stack>
      </Container>
    );
  }
  if (!data) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Typography role="status">טוען פעילויות…</Typography>
      </Container>
    );
  }
  return <Home data={data} />;
}

function Home({ data }: { data: ActivitiesFile }) {
  const params = useSearchParams();
  const [birth, setBirth] = useBirthMonth();
  const nearMe = useNearMe();
  const [dialog, setDialog] = useState<"age" | "month" | null>(null);
  const isWide = useMediaQuery((theme: Theme) => theme.breakpoints.up("md"), { noSsr: true });
  const [now] = useState(() => nowInTelAviv());

  const filters: Filters = useMemo(() => {
    const list = (key: string) => (params.get(key) ?? "").split(",");
    return {
      times: TIMES.filter((time) => list("time").includes(time)),
      areas: AREAS.filter((area) => list("area").includes(area)),
    };
  }, [params]);
  const showMap = params.get("view") === "map";

  // Kept in the URL so that copying the link shares the same view.
  function setParams(updates: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const query = next.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  const all = useMemo(() => locate(data, nearMe.coordinates), [data, nearMe.coordinates]);
  const matches = useMemo(() => matching(all, filters, birth), [all, filters, birth]);
  const daysWithActivities = useMemo(() => new Set(matches.map((a) => a.date)), [matches]);

  const requestedDay = params.get("date");
  const day =
    isIsoDate(requestedDay) && requestedDay >= now.today
      ? requestedDay
      : (nextDayWithActivities(all, now.today, now) ?? now.today);

  const dayMatches = useMemo(() => matches.filter((a) => a.date === day), [matches, day]);
  const sections = useMemo(() => daySections(dayMatches, birth, now), [dayMatches, birth, now]);
  // What already passed today is folded in the list, so it isn't counted or mapped.
  const ahead = useMemo(() => dayMatches.filter((a) => !isOver(a.time, a.date, now)), [dayMatches, now]);
  const nextDay = nextDayWithActivities(matches, plusDays(day, 1), now);

  const days = dayRow(data, now.today);
  if (!days.includes(day)) days.push(day);
  const hasFilters = filters.times.length > 0 || filters.areas.length > 0;

  const list = isPublished(data, day) ? (
    dayMatches.length > 0 ? (
      <ActivityList sections={sections} />
    ) : (
      <Stack spacing={1.5} alignItems="flex-start">
        <Typography>{hasFilters || birth ? "אין ביום הזה פעילויות שמתאימות לבחירה שלך." : "אין פעילויות ביום הזה."}</Typography>
        {nextDay && (
          <Button variant="contained" disableElevation onClick={() => setParams({ date: nextDay })}>
            לפעילויות הבאות: {longDate(nextDay)}
          </Button>
        )}
        {hasFilters && (
          <Button variant="outlined" onClick={() => setParams({ time: "", area: "" })}>
            ניקוי הסינון
          </Button>
        )}
      </Stack>
    )
  ) : (
    <Typography>
      הפעילויות עדיין לא פורסמו. <OfficialLink>לאתר הרשמי</OfficialLink>
    </Typography>
  );

  return (
    <Container maxWidth="lg" sx={{ pt: 1.5, pb: { xs: 11, md: 4 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Typography component="h1" variant="h6">
          פעילויות דיגיטף
        </Typography>
        <Button
          size="small"
          variant={birth ? "text" : "outlined"}
          startIcon={<ChildCareIcon />}
          onClick={() => setDialog("age")}
          sx={{ minHeight: 40 }}
        >
          {birth ? `${ageText(ageInMonths(birth, now.today))} · שינוי` : "התאמה לגיל הילד"}
        </Button>
      </Stack>

      <Stack spacing={1.25} sx={{ mb: 2 }}>
        <DayRow
          days={days}
          daysWithActivities={daysWithActivities}
          selected={day}
          today={now.today}
          onSelect={(date) => setParams({ date })}
          onOpenCalendar={() => setDialog("month")}
        />
        <FilterButtons
          filters={filters}
          locationStatus={nearMe.status}
          onChange={(next) => setParams({ time: next.times.join(","), area: next.areas.join(",") })}
          onToggleNearMe={nearMe.toggle}
        />
      </Stack>

      <Typography aria-live="polite" color="text.secondary" sx={{ mb: 1.5 }}>
        {longDate(day)}
        {ahead.length > 0 && ` · ${ahead.length === 1 ? "פעילות אחת" : `${ahead.length} פעילויות`}`}
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { md: "minmax(0, 1fr) minmax(0, 1fr)" }, gap: 3, alignItems: "start" }}>
        {(isWide || !showMap) && <Box>{list}</Box>}
        {(isWide || showMap) && (
          <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
            <ActivityMap activities={ahead} me={nearMe.coordinates} />
          </Box>
        )}
      </Box>

      <Typography component="footer" variant="body2" color="text.secondary" sx={{ mt: 4 }}>
        אתר לא רשמי, המידע מ<OfficialLink>אתר עיריית תל אביב-יפו</OfficialLink>. עודכן לאחרונה: {longDate(data.updatedAt)}.
      </Typography>

      {!isWide && (
        <Button
          variant="contained"
          startIcon={showMap ? <ListIcon /> : <MapIcon />}
          onClick={() => {
            setParams({ view: showMap ? "" : "map" });
            window.scrollTo({ top: 0 });
          }}
          sx={{
            position: "fixed",
            bottom: "calc(16px + env(safe-area-inset-bottom))",
            left: "50%",
            transform: "translateX(-50%)",
            minHeight: 48,
            px: 3,
            zIndex: 1000,
          }}
        >
          {showMap ? "רשימה" : "מפה"}
        </Button>
      )}

      {dialog === "age" && (
        <AgeDialog birth={birth} today={now.today} onSave={setBirth} onClose={() => setDialog(null)} />
      )}
      {dialog === "month" && (
        <MonthDialog
          daysWithActivities={daysWithActivities}
          selected={day}
          today={now.today}
          onSelect={(date) => setParams({ date })}
          onClose={() => setDialog(null)}
        />
      )}
    </Container>
  );
}
