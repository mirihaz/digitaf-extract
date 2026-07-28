import { useQuery } from "@tanstack/react-query";
import { fetchEvents, fetchLocations } from "@/lib/api";
import type { EventFilters } from "@/types";

export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: ["events", filters],
    queryFn: () => fetchEvents(filters),
  });
}

export function useLocations() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: fetchLocations,
  });
}
