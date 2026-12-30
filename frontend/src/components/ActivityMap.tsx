"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Box, Typography } from "@mui/material";
import { distanceText, OFFICIAL_DIGITAF_URL } from "@/lib/activities";
import { TIME_LABELS } from "@/lib/dates";
import type { Coordinates, LocatedActivity } from "@/types";

const TEL_AVIV_CENTER: [number, number] = [32.0753, 34.7818];

function countIcon(count: number) {
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    html: `<div style="width:34px;height:34px;border-radius:50%;background:#3D5A68;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:600 15px sans-serif">${count}</div>`,
  });
}

function FitToMarkers({ points }: { points: [number, number][] }) {
  const map = useMap();
  // Compared by value: refitting on every render would fight the parent's own zoom.
  const key = JSON.stringify(points);
  useEffect(() => {
    const parsed: [number, number][] = JSON.parse(key);
    if (parsed.length > 0) map.fitBounds(parsed, { padding: [40, 40], maxZoom: 15 });
  }, [key, map]);
  return null;
}

interface ActivityMapProps {
  activities: LocatedActivity[];
  me: Coordinates | null;
}

export default function ActivityMap({ activities, me }: ActivityMapProps) {
  const onMap = useMemo(() => activities.filter((a) => !a.online && a.place.lat !== null), [activities]);

  // By coordinates, since the two guides can spell the same place differently.
  const places = useMemo(() => {
    const groups = new Map<string, LocatedActivity[]>();
    for (const activity of onMap) {
      const key = `${activity.place.lat},${activity.place.lng}`;
      groups.set(key, [...(groups.get(key) ?? []), activity]);
    }
    return Array.from(groups, ([key, group]) => ({ key, group, place: group[0].place, distanceKm: group[0].distanceKm }));
  }, [onMap]);

  const points = places.map(({ place }): [number, number] => [place.lat!, place.lng!]);
  if (me) points.push([me.lat, me.lng]);
  const missing = activities.length - onMap.length;

  return (
    <Box>
      <Box
        sx={{
          height: { xs: "calc(100dvh - 400px)", md: "calc(100vh - 80px)" },
          minHeight: 300,
          borderRadius: 3,
          overflow: "hidden",
          border: "1px solid",
          borderColor: "divider",
          isolation: "isolate",
        }}
      >
        <MapContainer center={TEL_AVIV_CENTER} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitToMarkers points={points} />
          {me && (
            <CircleMarker
              center={[me.lat, me.lng]}
              radius={9}
              pathOptions={{ color: "#fff", weight: 3, fillColor: "#1A73E8", fillOpacity: 1 }}
            />
          )}
          {places.map(({ key, group, place, distanceKm }) => (
            <Marker
              key={key}
              position={[place.lat!, place.lng!]}
              icon={countIcon(group.length)}
              title={`${place.name}, ${group.length} פעילויות`}
            >
              <Popup maxHeight={240} minWidth={220}>
                <Box dir="rtl" sx={{ fontFamily: "var(--font-body), sans-serif", fontSize: 14, textAlign: "right" }}>
                  <strong>{place.name}</strong>
                  {distanceKm !== null && <div>{distanceText(distanceKm)}</div>}
                  {group.map((activity) => (
                    <Box key={activity.id} sx={{ mt: 1, pt: 1, borderTop: "1px solid #E8DFD0" }}>
                      <a href={activity.url ?? OFFICIAL_DIGITAF_URL} target="_blank" rel="noopener noreferrer">
                        {activity.title}
                      </a>
                      <div>{[activity.time && TIME_LABELS[activity.time], activity.ageLabel].filter(Boolean).join(" · ")}</div>
                    </Box>
                  ))}
                </Box>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </Box>
      {missing > 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {missing === 1 ? "פעילות אחת בלי מקום על המפה מופיעה" : `${missing} פעילויות בלי מקום על המפה מופיעות`} רק ברשימה.
        </Typography>
      )}
    </Box>
  );
}
