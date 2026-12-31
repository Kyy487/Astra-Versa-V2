import { useEffect, useMemo } from "react";
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import L, { type LatLngExpression } from "leaflet";
import type { DroneStatus, DropRecord } from "../../types";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { createQuadMarkerIcon, createWaypointPinIcon } from "../map/mapIcons";

export interface TrackPoint {
  lat: number;
  lon: number;
  time: number;
}

export interface SeedingTrajectoryMapProps {
  status: DroneStatus | null;
  track: TrackPoint[];
  drops: DropRecord[];
  trackDistanceM: number;
  onResetTrack: () => void;
}

function MapAutoSync({ center }: { center: { lat: number; lon: number } }) {
  const map = useMap();

  useEffect(() => {
    map.attributionControl?.setPrefix("Leaflet");
  }, [map]);

  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => map.invalidateSize({ animate: false });
    const t1 = window.setTimeout(invalidate, 80);
    const t2 = window.setTimeout(invalidate, 260);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(invalidate) : null;
    ro?.observe(container);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    map.setView([center.lat, center.lon], map.getZoom(), { animate: false });
  }, [map, center.lat, center.lon]);

  return null;
}

function createDropSequenceBadgeIcon(index: number) {
  const num = String(index + 1).padStart(2, "0");
  return L.divIcon({
    className: "ov-map-wp-icon",
    iconSize: [58, 28],
    iconAnchor: [29, 24],
    html: `
      <div class="drp-map-drop-tag">
        <span class="drp-map-drop-label">DROP ${num}</span>
        <span class="drp-map-drop-dot"></span>
      </div>
    `,
  });
}

function formatDistanceMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters < 1) return "--";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function SeedingTrajectoryMap({
  status,
  track,
  drops,
  trackDistanceM,
  onResetTrack,
}: SeedingTrajectoryMapProps) {
  const hasDroneGps = Boolean(
    status &&
      status.lat !== null &&
      status.lon !== null &&
      Number.isFinite(status.lat) &&
      Number.isFinite(status.lon) &&
      !(status.lat === 0 && status.lon === 0),
  );

  const center = useMemo(() => {
    if (hasDroneGps) {
      return { lat: status!.lat as number, lon: status!.lon as number };
    }
    if (track.length > 0) {
      const last = track[track.length - 1];
      return { lat: last.lat, lon: last.lon };
    }
    return DEFAULT_MAP_CENTER;
  }, [hasDroneGps, status, track]);

  const heading = status?.nav?.heading_deg ?? status?.yaw ?? null;
  const droneIcon = useMemo(() => createQuadMarkerIcon(heading, false), [heading]);
  const siteIcon = useMemo(() => createWaypointPinIcon("ITENAS", "site"), []);

  const trackCoords = useMemo<LatLngExpression[]>(
    () => track.map((p) => [p.lat, p.lon] as [number, number]),
    [track],
  );

  // Ordered oldest -> newest so DROP 01, DROP 02, DROP 03... are strictly sequential & unique
  const locatedDrops = useMemo(
    () =>
      [...drops]
        .filter((d) => d.lat !== null && d.lon !== null && Number.isFinite(d.lat) && Number.isFinite(d.lon))
        .sort((a, b) => a.time - b.time),
    [drops],
  );

  const altText = status?.alt != null && Number.isFinite(status.alt) ? `${status.alt.toFixed(1)}m` : "--";
  const satText = status?.satellites != null && Number.isFinite(status.satellites) ? String(Math.round(status.satellites)) : "--";

  return (
    <article className="drp-panel drp-map-panel" aria-label="Live mission seeding trajectory">
      <div className="drp-panel-head">
        <h2>LIVE MISSION SEEDING TRAJECTORY</h2>
      </div>

      <div className="drp-map-stage">
        <MapContainer
          center={[center.lat, center.lon] as LatLngExpression}
          zoom={17}
          className="drp-leaflet-canvas"
          zoomControl={false}
          scrollWheelZoom
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          <MapAutoSync center={center} />

          {trackCoords.length >= 2 ? (
            <Polyline
              positions={trackCoords}
              pathOptions={{ color: "#E61919", weight: 2.5, opacity: 0.92 }}
            />
          ) : null}

          {locatedDrops.map((drop, idx) => (
            <Circle
              key={`spread-${drop.time}-${idx}`}
              center={[drop.lat as number, drop.lon as number] as LatLngExpression}
              radius={6}
              pathOptions={{
                color: "#E61919",
                weight: 1.2,
                fillColor: "#E61919",
                fillOpacity: 0.18,
              }}
            />
          ))}

          {locatedDrops.map((drop, idx) => (
            <Marker
              key={`drop-pin-${drop.time}-${idx}`}
              position={[drop.lat as number, drop.lon as number] as LatLngExpression}
              icon={createDropSequenceBadgeIcon(idx)}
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

        {/* Top-Left Telemetry Overlay Pill */}
        <div className="drp-map-hud-tl gcs-mono-num" aria-label="Telemetri posisi GPS">
          <span>LAT <strong>{hasDroneGps ? (status!.lat as number).toFixed(5) : "--"}</strong></span>
          <i className="drp-sep" aria-hidden="true">|</i>
          <span>LON <strong>{hasDroneGps ? (status!.lon as number).toFixed(5) : "--"}</strong></span>
          <i className="drp-sep" aria-hidden="true">|</i>
          <span>ALT <strong>{altText}</strong></span>
          <i className="drp-sep" aria-hidden="true">|</i>
          <span>SAT <strong>{satText}</strong></span>
        </div>

        {/* Top-Right Tracking Status + Reset Jejak */}
        <div className="drp-map-hud-tr">
          <span className={`drp-track-pill gcs-mono-num ${hasDroneGps ? "is-live" : "is-standby"}`}>
            <i aria-hidden="true" />
            {hasDroneGps ? "LIVE TRACKING" : "STANDBY"}
          </span>
          <button
            type="button"
            className="drp-reset-btn"
            onClick={onResetTrack}
            disabled={track.length === 0}
            title={track.length === 0 ? "Belum ada jejak GPS tersimpan" : "Hapus jejak GPS lokal"}
          >
            Reset Jejak
          </button>
        </div>

        {/* Bottom Overlay Strip */}
        <div className="drp-map-hud-bottom gcs-mono-num">
          <span>TITIK JEJAK GPS: <strong>{track.length}</strong></span>
          <i className="drp-sep" aria-hidden="true">|</i>
          <span>JARAK TOTAL: <strong>{formatDistanceMeters(trackDistanceM)}</strong></span>
          <i className="drp-sep" aria-hidden="true">|</i>
          <span>TOTAL DROP: <strong>{drops.length}</strong></span>
        </div>
      </div>
    </article>
  );
}
