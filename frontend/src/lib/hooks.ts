import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isBirthMonth, type BirthMonth } from "@/lib/age";
import type { ActivitiesFile, Coordinates } from "@/types";

const DATA_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/data/activities.json`;

export function useActivitiesFile() {
  return useQuery({
    queryKey: ["activities"],
    queryFn: async (): Promise<ActivitiesFile> => {
      const response = await fetch(DATA_URL);
      if (!response.ok) throw new Error(`Loading activities failed with ${response.status}`);
      return response.json();
    },
  });
}

// Private browsing can block storage. The app then simply forgets.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

export function useBirthMonth(): [BirthMonth | null, (value: BirthMonth | null) => void] {
  const [birth, setBirth] = useState<BirthMonth | null>(() => {
    const saved = read("birthMonth");
    return isBirthMonth(saved) ? saved : null;
  });
  const save = useCallback((value: BirthMonth | null) => {
    write("birthMonth", value);
    setBirth(value);
  }, []);
  return [birth, save];
}

export type LocationStatus = "off" | "loading" | "on" | "failed";

/** The location itself is only held in memory. What is saved is that the
 * parent turned "near me" on, so that it is still on next time. */
export function useNearMe() {
  const [status, setStatus] = useState<LocationStatus>("off");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);

  const turnOn = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("failed");
      return;
    }
    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ lat: coords.latitude, lng: coords.longitude });
        setStatus("on");
        write("nearMe", "1");
      },
      () => {
        setStatus("failed");
        write("nearMe", null);
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  }, []);

  const turnOff = useCallback(() => {
    setStatus("off");
    setCoordinates(null);
    write("nearMe", null);
  }, []);

  useEffect(() => {
    if (read("nearMe") !== "1" || !navigator.permissions) return;
    // Never ask for permission on opening: only go on if it was already given.
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => permission.state === "granted" && turnOn())
      .catch(() => {});
  }, [turnOn]);

  return { status, coordinates, toggle: status === "on" ? turnOff : turnOn };
}
