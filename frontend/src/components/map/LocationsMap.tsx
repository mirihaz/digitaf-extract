"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Box, Typography } from "@mui/material";
import type { Location } from "@/types";

// Leaflet's default marker icon references image URLs that don't survive
// bundling; point them at the CDN copies instead.
const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const TEL_AVIV_CENTER: [number, number] = [32.0853, 34.7818];

interface LocationsMapProps {
  locations: Location[];
}

export default function LocationsMap({ locations }: LocationsMapProps) {
  const withCoordinates = locations.filter(
    (l): l is Location & { latitude: number; longitude: number } => l.latitude != null && l.longitude != null
  );

  return (
    <Box
      sx={{
        mb: 3,
        p: 1,
        borderRadius: 3,
        bgcolor: "background.paper",
        border: "1px solid #E8DFD0",
        boxShadow: "0 2px 12px rgba(120,100,70,0.08)",
      }}
    >
      <Box sx={{ height: 320, borderRadius: 2, overflow: "hidden" }}>
        <MapContainer center={TEL_AVIV_CENTER} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {withCoordinates.map((location) => (
            <Marker key={location.id} position={[location.latitude, location.longitude]} icon={markerIcon}>
              <Popup>
                <strong>{location.name}</strong>
                {location.area && <div>{location.area}</div>}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </Box>
      {locations.length > withCoordinates.length && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 1, pt: 0.5 }}>
          {locations.length - withCoordinates.length} מיקומים ללא כתובת הניתנת למיפוי אינם מוצגים.
        </Typography>
      )}
    </Box>
  );
}
