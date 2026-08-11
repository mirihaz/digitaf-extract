"use client";

import { useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, Container, Stack, Typography } from "@mui/material";
import { format, parseISO } from "date-fns";
import { he } from "date-fns/locale";

import ActivityCalendar from "@/components/calendar/ActivityCalendar";
import ActivityList from "@/components/activities/ActivityList";
import FiltersBar, { type FiltersValue } from "@/components/filters/FiltersBar";
import HeroIllustration from "@/components/HeroIllustration";
import { useEvents } from "@/lib/hooks";
import { getViewRange } from "@/lib/dateRange";
import type { CalendarView, Location, TimeOfDay } from "@/types";

// Leaflet touches `window` at import time, so the map can only render client-side.
const LocationsMap = dynamic(() => import("@/components/map/LocationsMap"), { ssr: false });

function parseView(value: string | null): CalendarView {
  return value === "week" || value === "day" ? value : "month";
}

export default function HomeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedDate = useMemo(() => {
    const raw = searchParams.get("date");
    if (!raw) return new Date();
    try {
      return parseISO(raw);
    } catch {
      return new Date();
    }
  }, [searchParams]);

  const view = parseView(searchParams.get("view"));

  const filters: FiltersValue = {
    area: searchParams.get("area") ?? undefined,
    locationId: searchParams.get("locationId") ? Number(searchParams.get("locationId")) : undefined,
    ageMonths: searchParams.get("ageMonths") ? Number(searchParams.get("ageMonths")) : undefined,
    timeOfDay: (searchParams.get("timeOfDay") as TimeOfDay | null) ?? undefined,
  };

  const updateParams = useCallback(
    (updates: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === "") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      router.replace(`/?${next.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const range = getViewRange(view, selectedDate);
  const { data: events = [], isLoading } = useEvents({
    dateFrom: range.from,
    dateTo: range.to,
    area: filters.area,
    locationId: filters.locationId,
    ageMonths: filters.ageMonths,
    timeOfDay: filters.timeOfDay,
  });

  const selectedIso = format(selectedDate, "yyyy-MM-dd");
  const dayEvents = events.filter((event) => event.event_date === selectedIso);

  const locations = useMemo(() => {
    const byId = new Map<number, Location>();
    for (const event of events) {
      byId.set(event.location.id, event.location);
    }
    return Array.from(byId.values());
  }, [events]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <HeroIllustration />

      <Typography variant="h4" component="h1" gutterBottom>
        פעילויות דיגיטף
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        עיינו בפעילויות דיגיטף הרשמיות להורים בתל אביב.
      </Typography>

      <FiltersBar
        value={filters}
        onChange={(next) =>
          updateParams({
            area: next.area,
            locationId: next.locationId,
            ageMonths: next.ageMonths,
            timeOfDay: next.timeOfDay,
          })
        }
      />

      <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="flex-start">
        <Box sx={{ flex: "2 1 480px", minWidth: 0, width: "100%" }}>
          <ActivityCalendar
            view={view}
            selectedDate={selectedDate}
            events={events}
            onViewChange={(nextView) => updateParams({ view: nextView })}
            onSelectDate={(nextDate) => updateParams({ date: format(nextDate, "yyyy-MM-dd") })}
          />

          <LocationsMap locations={locations} />
        </Box>

        <Box
          sx={{
            flex: "1 1 340px",
            minWidth: 0,
            width: "100%",
            position: { md: "sticky" },
            top: { md: 16 },
            maxHeight: { md: "calc(100vh - 32px)" },
            overflowY: { md: "auto" },
            // Scrolling in `ltr` puts the scrollbar on the right even though
            // the page is RTL; the nested `rtl` box restores normal reading
            // direction for the content itself.
            direction: "ltr",
          }}
        >
          <Box sx={{ direction: "rtl" }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>
              {format(selectedDate, "EEEE, d בMMMM", { locale: he })}
            </Typography>
            <ActivityList events={dayEvents} isLoading={isLoading} />
          </Box>
        </Box>
      </Stack>
    </Container>
  );
}
