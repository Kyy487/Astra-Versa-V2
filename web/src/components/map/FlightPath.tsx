import { Polyline } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { LatLon } from "../../utils/geo";

interface FlightPathProps {
  points: LatLon[];
  color?: string;
}

export function FlightPath({ points, color = "#6f8f72" }: FlightPathProps) {
  const coords: LatLngExpression[] = points
    .filter((p) => p.lat !== undefined && p.lon !== undefined)
    .map((p) => [p.lat, p.lon] as [number, number]);

  if (coords.length < 2) {
    return null;
  }

  return <Polyline positions={coords} pathOptions={{ color, weight: 4, opacity: 0.9 }} />;
}
