"use client";

import "leaflet/dist/leaflet.css";
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMapEvents } from "react-leaflet";
import { CATEGORY_META, DEMAND_META } from "@/lib/client/constants";
import { formatNumber } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { useRemountKey } from "@/lib/client/useRemountKey";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";

export type SelectedCompetitor = ScoringResult["competitors"][number];

type CompetitorMapProps = {
  center: { lat: number; lng: number };
  radiusKm: number;
  competitors: ScoringResult["competitors"];
  demandPoints: ScoringResult["demandPoints"];
  activeCategories: Set<BusinessCategory>;
  showDemandPoints: boolean;
  pickMode: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onMapPick: (lat: number, lng: number) => void;
  onSelectCompetitor: (competitor: SelectedCompetitor) => void;
};

function MapClickPicker({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      if (!enabled) return;
      onPick(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export function CompetitorMap({
  center,
  radiusKm,
  competitors,
  demandPoints,
  activeCategories,
  showDemandPoints,
  pickMode,
  pickedCoords,
  onMapPick,
  onSelectCompetitor,
}: CompetitorMapProps) {
  const { locale } = useLocale();
  const zoom = radiusKm <= 0.5 ? 15 : radiusKm <= 1 ? 14 : 13;
  const visibleCompetitors = competitors.filter((c) => activeCategories.has(c.category));
  const remountKey = useRemountKey();

  return (
    <div
      className={`relative h-[380px] w-full overflow-hidden rounded-2xl border sm:h-[460px] ${
        pickMode ? "border-accent ring-2 ring-accent/25" : "border-line/12"
      }`}
    >
      <MapContainer
        key={remountKey}
        center={[center.lat, center.lng]}
        zoom={zoom}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickPicker enabled={pickMode} onPick={onMapPick} />

        {/* Radius Circle */}
        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: "#5266EB",
            weight: 2,
            fillColor: "#5266EB",
            fillOpacity: 0.08,
          }}
        />

        {/* Center Target Pin */}
        <CircleMarker
          center={[center.lat, center.lng]}
          radius={9}
          pathOptions={{
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#5266EB",
            fillOpacity: 1,
          }}
        >
          <Popup>
            <div className="text-xs">
              <p className="font-semibold text-strong">
                {tx(locale, "Titik Lokasi Target", "Target Location Point")}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted">
                {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
              </p>
              <p className="mt-0.5 text-muted">
                {tx(locale, "Radius analisis", "Analysis radius")}: {radiusKm} km
              </p>
            </div>
          </Popup>
        </CircleMarker>

        {/* Demand Points */}
        {showDemandPoints &&
          demandPoints.map((dp) => {
            const meta = DEMAND_META[dp.source];
            return (
              <CircleMarker
                key={`demand-${dp.id}`}
                center={[dp.lat, dp.lng]}
                radius={5}
                pathOptions={{
                  color: "#FFFFFF",
                  weight: 1.5,
                  fillColor: meta.color,
                  fillOpacity: 0.7,
                }}
              >
                <Popup>
                  <div className="text-xs">
                    <span
                      className="inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {tx(locale, "Sumber Permintaan", "Demand Source")} · {meta.label}
                    </span>
                    <p className="mt-1 font-medium text-strong">
                      {dp.name || `${meta.label} (OSM)`}
                    </p>
                    <p className="mt-0.5 text-muted tabular-nums">
                      {tx(locale, "Jarak", "Distance")}: {formatNumber(dp.distanceKm, 2, locale)} km
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

        {/* Competitor Markers */}
        {visibleCompetitors.map((comp) => {
          const meta = CATEGORY_META[comp.category];
          return (
            <CircleMarker
              key={`comp-${comp.id}-${comp.category}`}
              center={[comp.lat, comp.lng]}
              radius={comp.isManual ? 8.5 : 7}
              pathOptions={
                comp.isManual
                  ? {
                      color: "#1E1E2A",
                      weight: 3,
                      fillColor: meta.color,
                      fillOpacity: 0.95,
                    }
                  : {
                      color: "#FFFFFF",
                      weight: 2,
                      fillColor: meta.color,
                      fillOpacity: 0.9,
                    }
              }
              eventHandlers={{
                click: () => onSelectCompetitor(comp),
              }}
            >
              <Popup>
                <div className="min-w-[160px] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.shortLabel}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                        comp.isManual ? "bg-accent text-white" : "bg-raised text-muted"
                      }`}
                    >
                      {comp.isManual ? tx(locale, "Manual", "Manual") : "OSM"}
                    </span>
                  </div>
                  <p className="mt-1.5 font-semibold text-strong">
                    {comp.name || tx(locale, `${meta.label} tanpa nama`, `${meta.label} (unnamed)`)}
                  </p>
                  <p className="mt-0.5 text-muted tabular-nums">
                    {tx(locale, "Jarak", "Distance")}: {formatNumber(comp.distanceKm, 2, locale)} km{" "}
                    {tx(locale, "dari titik target", "from the target point")}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Picked Coordinate Preview for Adding Manual Competitor */}
        {pickMode && pickedCoords && (
          <CircleMarker
            center={[pickedCoords.lat, pickedCoords.lng]}
            radius={8}
            pathOptions={{
              color: "#1E1E2A",
              weight: 2.5,
              dashArray: "4 3",
              fillColor: "#5266EB",
              fillOpacity: 0.5,
            }}
          />
        )}
      </MapContainer>

      {pickMode && (
        <div className="pointer-events-none absolute left-3 top-3 z-[400] rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-strong shadow-md">
          {tx(
            locale,
            "Mode Pilih Titik Aktif — Klik peta untuk mengisi koordinat kompetitor",
            "Point Picking Mode Active — Click the map to fill competitor coordinates",
          )}
        </div>
      )}
    </div>
  );
}
