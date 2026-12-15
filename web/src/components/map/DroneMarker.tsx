import { Marker } from "react-leaflet";
import L from "leaflet";
import type { LatLngExpression } from "leaflet";

interface DroneMarkerProps {
  lat: number;
  lon: number;
  heading?: number | null;
}

export function DroneMarker({ lat, lon, heading = null }: DroneMarkerProps) {
  const rotation = typeof heading === "number" && Number.isFinite(heading) ? heading : null;
  const headingHtml =
    rotation === null
      ? ""
      : `<span class="drone-marker-heading" style="transform: translateX(-50%) rotate(${rotation}deg);"></span>`;
  const icon = L.divIcon({
    className: "",
    html: `<div class="drone-marker">${headingHtml}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  return <Marker position={[lat, lon] as LatLngExpression} icon={icon} />;
}
