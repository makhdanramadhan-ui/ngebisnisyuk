"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { cn } from "@/lib/client/format";
import { useRemountKey } from "@/lib/client/useRemountKey";

type LocationPickerMapProps = {
  lat: number;
  lng: number;
  radiusKm: 0.5 | 1 | 2;
  onSelectPoint: (lat: number, lng: number) => void;
  className?: string;
  hideHint?: boolean;
};

function RecenterOnChange({ lat, lng, radiusKm }: { lat: number; lng: number; radiusKm: number }) {
  const map = useMap();

  useEffect(() => {
    const targetZoom = radiusKm <= 0.5 ? 15 : radiusKm <= 1 ? 14 : 13;
    map.setView([lat, lng], targetZoom, { animate: true });
  }, [lat, lng, radiusKm, map]);

  return null;
}

function ClickHandler({ onSelectPoint }: { onSelectPoint: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onSelectPoint(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export function LocationPickerMap({
  lat,
  lng,
  radiusKm,
  onSelectPoint,
  className,
  hideHint = false,
}: LocationPickerMapProps) {
  const remountKey = useRemountKey();

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-[18px] border border-line/12",
        className ?? "h-[320px] sm:h-[380px]",
      )}
    >
      <MapContainer
        key={remountKey}
        center={[lat, lng]}
        zoom={14}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterOnChange lat={lat} lng={lng} radiusKm={radiusKm} />
        <ClickHandler onSelectPoint={onSelectPoint} />
        <ZoomControl position="bottomright" />

        <Circle
          center={[lat, lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: "#5266EB",
            weight: 2,
            fillColor: "#5266EB",
            fillOpacity: 0.1,
          }}
        />
        <CircleMarker
          center={[lat, lng]}
          radius={9}
          pathOptions={{
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#5266EB",
            fillOpacity: 1,
          }}
        />
      </MapContainer>

      {!hideHint && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-full mercury-frosted px-3 py-1 text-xs text-strong">
          Klik titik mana saja di peta Indonesia untuk memindahkan pin
        </div>
      )}
    </div>
  );
}
