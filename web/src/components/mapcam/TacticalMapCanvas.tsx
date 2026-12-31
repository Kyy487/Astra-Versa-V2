import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Polygon, Polyline, TileLayer, useMap } from "react-leaflet";
import type { LatLngExpression, Map as LeafletMap } from "leaflet";
import type { DroneStatus, DropRecord } from "../../types";
import type { FlightPathPoint } from "../../utils/flight";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { createQuadMarkerIcon, createWaypointPinIcon } from "../map/mapIcons";

export type MapLayerMode = "satellite" | "dark";

export interface TacticalMapCanvasProps {
  status: DroneStatus | null;
  points: FlightPathPoint[];
  drops: DropRecord[];
  layerMode: MapLayerMode;
  onToggleLayer: (mode: MapLayerMode) => void;
  layoutKey: string;
}

function MapController({
  center,
  layoutKey,
  onReady,
}: {
  center: { lat: number; lon: number };
  layoutKey: string;
  onReady: (map: LeafletMap) => void;
}) {
  const map = useMap();

  useEffect(() => {
    map.attributionControl?.setPrefix("Leaflet");
    onReady(map);
  }, [map, onReady]);

  useEffect(() => {
    const run = () => map.invalidateSize({ animate: false });
    const t1 = window.setTimeout(run, 60);
    const t2 = window.setTimeout(run, 240);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [map, layoutKey]);

  useEffect(() => {
    const container = map.getContainer();
    const ro = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => map.invalidateSize({ animate: false }))
      : null;
    ro?.observe(container);
    return () => ro?.disconnect();
  }, [map]);

  useEffect(() => {
    map.panTo([center.lat, center.lon], { animate: true, duration: 0.4 });
  }, [map, center.lat, center.lon]);

  return null;
}

export function TacticalMapCanvas({
  status,
  points,
  drops,
  layerMode,
  onToggleLayer,
  layoutKey,
}: TacticalMapCanvasProps) {
  const [map, setMap] = useState<LeafletMap | null>(null);

  const hasDroneGps = Boolean(
    status &&
      status.lat !== null &&
      status.lon !== null &&
      Number.isFinite(status.lat) &&
      Number.isFinite(status.lon),
  );

  const center = useMemo(
    () =>
      hasDroneGps
        ? { lat: status!.lat as number, lon: status!.lon as number }
        : DEFAULT_MAP_CENTER,
    [hasDroneGps, status],
  );

  const heading = status?.nav?.heading_deg ?? status?.yaw ?? null;
  const droneIcon = useMemo(() => createQuadMarkerIcon(heading, true), [heading]);

  const routeCoords = useMemo<LatLngExpression[]>(() => {
    return points.map((p) => [p.lat, p.lon] as [number, number]);
  }, [points]);

  // Sequential unique waypoints (WP1, WP2, WP3...) built from real drop points + active mission target
  const waypoints = useMemo(() => {
    const list: { id: string; label: string; lat: number; lon: number }[] = [];
    drops
      .filter((d) => d.lat !== null && d.lon !== null && Number.isFinite(d.lat) && Number.isFinite(d.lon))
      .forEach((d, idx) => {
        list.push({
          id: `drop-${d.time}-${idx}`,
          label: `WP${idx + 1}`,
          lat: d.lat as number,
          lon: d.lon as number,
        });
      });

    const nextLat = status?.mission?.next_wp_lat;
    const nextLon = status?.mission?.next_wp_lon;
    if (
      typeof nextLat === "number" &&
      typeof nextLon === "number" &&
      Number.isFinite(nextLat) &&
      Number.isFinite(nextLon)
    ) {
      const nextNum = list.length + 1;
      list.push({
        id: "mission-target",
        label: `WP${nextNum}`,
        lat: nextLat,
        lon: nextLon,
      });
    }
    return list;
  }, [drops, status?.mission?.next_wp_lat, status?.mission?.next_wp_lon]);

  const missionPolygon = useMemo<LatLngExpression[] | null>(() => {
    if (waypoints.length >= 3) {
      return waypoints.map((w) => [w.lat, w.lon] as [number, number]);
    }
    return null;
  }, [waypoints]);

  const siteIcon = useMemo(() => createWaypointPinIcon("ITENAS", "site"), []);

  function recenter() {
    map?.setView([center.lat, center.lon], Math.max(map.getZoom(), 16), { animate: true });
  }

  return (
    <div className={`mc-map-base ${layerMode === "satellite" ? "mc-map-sat" : "mc-map-dark"}`}>
      <MapContainer
        center={[center.lat, center.lon] as LatLngExpression}
        zoom={16}
        className="mc-leaflet-full"
        zoomControl={false}
        scrollWheelZoom
      >
        {layerMode === "satellite" ? (
          <>
            <TileLayer
              key="esri-imagery"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="&copy; Esri, Maxar, Earthstar Geographics"
              maxZoom={19}
            />
            <TileLayer
              key="esri-labels"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              opacity={0.75}
              maxZoom={19}
            />
          </>
        ) : (
          <TileLayer
            key="osm-dark"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
        )}

        <MapController center={center} layoutKey={layoutKey} onReady={setMap} />

        {missionPolygon ? (
          <Polygon
            positions={missionPolygon}
            pathOptions={{
              color: "#E61919",
              weight: 2.5,
              fillColor: "#E61919",
              fillOpacity: 0.12,
            }}
          />
        ) : null}

        {routeCoords.length >= 2 ? (
          <Polyline
            positions={routeCoords}
            pathOptions={{ color: "#E61919", weight: 2.5, opacity: 0.94 }}
          />
        ) : null}

        {waypoints.map((wp) => (
          <Marker
            key={wp.id}
            position={[wp.lat, wp.lon] as LatLngExpression}
            icon={createWaypointPinIcon(wp.label, "waypoint")}
          />
        ))}

        {!hasDroneGps ? (
          <Marker
            position={[DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lon] as LatLngExpression}
            icon={siteIcon}
          />
        ) : null}

        <Marker position={[center.lat, center.lon] as LatLngExpression} icon={droneIcon} />
      </MapContainer>

      {/* Right-Aligned Compact Corner Control Stack (Layer Toggle -> Zoom Stack -> GPS Pill) */}
      <div className="mc-map-corner-stack" aria-label="Kontrol lapisan, zoom, dan status GPS peta">
        <div className="mc-layer-switch" role="group" aria-label="Mode peta">
          <button
            type="button"
            className={`mc-layer-btn${layerMode === "satellite" ? " is-active" : ""}`}
            aria-pressed={layerMode === "satellite"}
            onClick={() => onToggleLayer("satellite")}
          >
            SATELIT
          </button>
          <button
            type="button"
            className={`mc-layer-btn${layerMode === "dark" ? " is-active" : ""}`}
            aria-pressed={layerMode === "dark"}
            onClick={() => onToggleLayer("dark")}
          >
            DARK
          </button>
        </div>

        <div className="mc-zoom-stack">
          <button
            type="button"
            className="mc-zoom-btn"
            onClick={() => map?.zoomIn()}
            aria-label="Perbesar peta"
            title="Perbesar peta"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button
            type="button"
            className="mc-zoom-btn"
            onClick={() => map?.zoomOut()}
            aria-label="Perkecil peta"
            title="Perkecil peta"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>
          <button
            type="button"
            className="mc-zoom-btn"
            onClick={recenter}
            aria-label="Pusatkan ke drone"
            title={hasDroneGps ? "Pusatkan ke GPS drone" : "Pusatkan ke lokasi ITENAS"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="6" />
              <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
              <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
            </svg>
          </button>
        </div>

        <div
          className={`mc-gps-source-pill gcs-mono-num ${hasDroneGps ? "is-live" : "is-default"}`}
          role="status"
        >
          <i aria-hidden="true" />
          <span>{hasDroneGps ? "GPS Drone · Live" : "Lokasi: Default ITENAS"}</span>
        </div>
      </div>
    </div>
  );
}
