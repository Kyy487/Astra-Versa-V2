import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Polygon, Polyline, TileLayer, useMap } from "react-leaflet";
import type { LatLngExpression, Map as LeafletMap } from "leaflet";
import type { DroneStatus, DropRecord, TelemetrySample } from "../../types";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { createQuadMarkerIcon, createWaypointPinIcon } from "../map/mapIcons";

export interface LiveMiniMapProps {
  status: DroneStatus | null;
  history: TelemetrySample[];
  drops: DropRecord[];
}

function MapSync({ center, onReady }: { center: { lat: number; lon: number }; onReady: (map: LeafletMap) => void }) {
  const map = useMap();

  useEffect(() => {
    map.attributionControl?.setPrefix("Leaflet");
    onReady(map);
  }, [map, onReady]);

  useEffect(() => {
    map.setView([center.lat, center.lon], map.getZoom(), { animate: false });
  }, [map, center.lat, center.lon]);

  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => map.invalidateSize({ animate: false });
    const t1 = window.setTimeout(invalidate, 80);
    const t2 = window.setTimeout(invalidate, 280);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(invalidate) : null;
    ro?.observe(container);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
    };
  }, [map]);

  return null;
}

export function LiveMiniMap({ status, history, drops }: LiveMiniMapProps) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const hasDroneGps =
    status?.lat !== null &&
    status?.lat !== undefined &&
    status?.lon !== null &&
    status?.lon !== undefined &&
    Number.isFinite(status.lat) &&
    Number.isFinite(status.lon);

  const center = useMemo(
    () =>
      hasDroneGps
        ? { lat: status!.lat as number, lon: status!.lon as number }
        : DEFAULT_MAP_CENTER,
    [hasDroneGps, status],
  );

  const heading = status?.nav?.heading_deg ?? status?.yaw ?? null;
  const droneIcon = useMemo(() => createQuadMarkerIcon(heading), [heading]);

  const routePoints = useMemo<LatLngExpression[]>(() => {
    return history
      .filter((s) => s.lat !== null && s.lon !== null && Number.isFinite(s.lat) && Number.isFinite(s.lon))
      .map((s) => [s.lat as number, s.lon as number] as [number, number]);
  }, [history]);

  // Waypoints from real drop records + active mission next waypoint
  const waypoints = useMemo(() => {
    const list: { id: string; label: string; lat: number; lon: number }[] = [];
    drops
      .filter((d) => d.lat !== null && d.lon !== null && Number.isFinite(d.lat) && Number.isFinite(d.lon))
      .slice(0, 6)
      .forEach((d, idx) => {
        list.push({ id: `drop-${d.time}-${idx}`, label: `WP${idx + 1}`, lat: d.lat as number, lon: d.lon as number });
      });

    const mLat = status?.mission?.next_wp_lat;
    const mLon = status?.mission?.next_wp_lon;
    if (typeof mLat === "number" && typeof mLon === "number" && Number.isFinite(mLat) && Number.isFinite(mLon)) {
      const wpNum = status?.mission?.current_wp ?? list.length + 1;
      list.push({ id: "mission-next", label: `WP${wpNum}`, lat: mLat, lon: mLon });
    }
    return list;
  }, [drops, status?.mission?.current_wp, status?.mission?.next_wp_lat, status?.mission?.next_wp_lon]);

  // Mission polygon when >= 3 real waypoints exist
  const missionPolygon = useMemo<LatLngExpression[] | null>(() => {
    if (waypoints.length >= 3) {
      return waypoints.map((w) => [w.lat, w.lon] as [number, number]);
    }
    return null;
  }, [waypoints]);

  const homeIcon = useMemo(() => createWaypointPinIcon("ITENAS", "site"), []);

  return (
    <article className="ov-panel ov-map-panel" aria-label="Posisi drone live map">
      <div className="ov-panel-head">
        <h2>POSISI DRONE // LIVE MAP</h2>
        <Link to="/map" className="ov-panel-link">
          PETA PENUH
        </Link>
      </div>

      <div className="ov-map-stage" ref={wrapRef}>
        <MapContainer
          center={[center.lat, center.lon] as LatLngExpression}
          zoom={16}
          className="ov-leaflet-canvas"
          zoomControl={false}
          scrollWheelZoom
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <MapSync center={center} onReady={setMap} />

          {missionPolygon ? (
            <Polygon
              positions={missionPolygon}
              pathOptions={{
                color: "#E61919",
                weight: 1.6,
                fillColor: "#E61919",
                fillOpacity: 0.14,
              }}
            />
          ) : null}

          {routePoints.length >= 2 ? (
            <Polyline
              positions={routePoints}
              pathOptions={{ color: "#E61919", weight: 2.2, opacity: 0.9 }}
            />
          ) : null}

          {waypoints.map((wp) => (
            <Marker
              key={wp.id}
              position={[wp.lat, wp.lon] as LatLngExpression}
              icon={createWaypointPinIcon(wp.label, "site")}
            />
          ))}

          {!hasDroneGps ? (
            <Marker
              position={[DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lon] as LatLngExpression}
              icon={homeIcon}
            />
          ) : null}

          <Marker position={[center.lat, center.lon] as LatLngExpression} icon={droneIcon} />
        </MapContainer>

        {/* Custom Matte Dark Zoom Controls */}
        <div className="ov-map-zoom" aria-label="Kontrol zoom peta">
          <button
            type="button"
            className="ov-map-zoom-btn"
            onClick={() => map?.zoomIn()}
            aria-label="Perbesar peta"
          >
            +
          </button>
          <button
            type="button"
            className="ov-map-zoom-btn"
            onClick={() => map?.zoomOut()}
            aria-label="Perkecil peta"
          >
            −
          </button>
        </div>

        {/* Bottom-Left Coordinate Pill */}
        <div className="ov-map-coord-pill gcs-mono-num" aria-label="Koordinat peta">
          <span>LAT: {hasDroneGps ? center.lat.toFixed(5) : `${center.lat.toFixed(5)} (SITE)`}</span>
          <span>LON: {center.lon.toFixed(5)}</span>
        </div>
      </div>
    </article>
  );
}
