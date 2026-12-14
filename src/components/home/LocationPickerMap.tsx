"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef } from "react";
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

function getTargetZoom(radiusKm: number) {
  return radiusKm <= 0.5 ? 15 : radiusKm <= 1 ? 14 : 13;
}

function RecenterOnChange({ lat, lng, radiusKm }: { lat: number; lng: number; radiusKm: number }) {
  const map = useMap();

  useEffect(() => {
    map.setView([lat, lng], getTargetZoom(radiusKm), { animate: true });
  }, [lat, lng, radiusKm, map]);

  return null;
}

function RecenterButton({ lat, lng, radiusKm }: { lat: number; lng: number; radiusKm: number }) {
  const map = useMap();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
  }, []);

  return (
    <div ref={containerRef} className="absolute bottom-7 right-12 z-[450]">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          map.setView([lat, lng], getTargetZoom(radiusKm), { animate: true });
        }}
        title="Tengahkan kembali ke titik semula"
        aria-label="Tengahkan kembali ke titik semula"
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line/15 bg-surface/90 px-3 text-[11px] font-medium text-strong shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-colors hover:border-accent/50 hover:bg-raised-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
      >
        <LocateFixed className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
        <span>Tengahkan titik</span>
      </button>
    </div>
  );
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
        <RecenterButton lat={lat} lng={lng} radiusKm={radiusKm} />
        <ClickHandler onSelectPoint={onSelectPoint} />
        <ZoomControl position="bottomright" />

        <Circle
          center={[lat, lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: "#4F7DF0",
            weight: 2,
            fillColor: "#4F7DF0",
            fillOpacity: 0.1,
          }}
        />
        <CircleMarker
          center={[lat, lng]}
          radius={9}
          pathOptions={{
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#4F7DF0",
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
