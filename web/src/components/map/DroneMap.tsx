import { MapContainer, ScaleControl, TileLayer, useMap } from "react-leaflet";
import { useEffect, type ReactNode } from "react";
import type { LatLngExpression, Map as LeafletMap } from "leaflet";
import type { LatLon } from "../../utils/geo";

interface DroneMapProps {
  center: LatLon | null;
  zoom: number;
  className?: string;
  showScale?: boolean;
  zoomControl?: boolean;
  onMapReady?: (map: LeafletMap) => void;
  children?: ReactNode;
}

function DroneView({ center, zoom }: { center: LatLon; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lon], zoom);
  }, [map, center.lat, center.lon, zoom]);

  useEffect(() => {
    const node = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(node);
    return () => observer.disconnect();
  }, [map]);

  return null;
}

function MapReady({ onMapReady }: { onMapReady?: (map: LeafletMap) => void }) {
  const map = useMap();
  useEffect(() => {
    onMapReady?.(map);
  }, [map, onMapReady]);
  return null;
}

export function DroneMap({
  center,
  zoom,
  className,
  showScale = false,
  zoomControl = true,
  onMapReady,
  children,
}: DroneMapProps) {
  const containerClass = className ? `map-container ${className}` : "map-container";
  if (!center) {
    return <div className={containerClass}>Belum ada posisi GPS</div>;
  }
  return (
    <MapContainer
      center={[center.lat, center.lon] as LatLngExpression}
      zoom={zoom}
      className={containerClass}
      scrollWheelZoom
      zoomControl={zoomControl}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <DroneView center={center} zoom={zoom} />
      <MapReady onMapReady={onMapReady} />
      {showScale ? <ScaleControl position="bottomleft" imperial={false} /> : null}
      {children}
    </MapContainer>
  );
}
