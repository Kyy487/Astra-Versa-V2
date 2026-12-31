import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CommandShell } from "../components/layout/CommandShell";
import { HudControlsBar } from "../components/mapcam/HudControlsBar";
import { LiveCameraPanel } from "../components/mapcam/LiveCameraPanel";
import { MissionDeckPanel, type ExportKind } from "../components/mapcam/MissionDeckPanel";
import { RouteAnalysisPanel } from "../components/mapcam/RouteAnalysisPanel";
import { TacticalMapCanvas, type MapLayerMode } from "../components/mapcam/TacticalMapCanvas";
import { useToast } from "../components/ui/Toast";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDropHold } from "../hooks/useDropHold";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { flightPathFromHistory, summarizeFlight, type FlightPathPoint } from "../utils/flight";
import { exportFlightExcel, exportFlightPdf } from "../utils/reports";
import "../styles/overview.css";
import "../styles/map-page.css";

type TrackPoint = { lat: number; lon: number; time?: number; alt?: number | null; speed?: number | null };

const TRACK_KEY = "astra.drop.track.v1";

function loadTrack(): TrackPoint[] {
  try {
    const raw = localStorage.getItem(TRACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p) => {
        const r = p as Partial<TrackPoint>;
        const lat = Number(r.lat);
        const lon = Number(r.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          lat,
          lon,
          time: Number(r.time) || undefined,
          alt: r.alt ?? null,
          speed: r.speed ?? null,
        } as TrackPoint;
      })
      .filter((p): p is TrackPoint => p !== null);
  } catch {
    return [];
  }
}

function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function buildKml(points: FlightPathPoint[], drops: { time: number; lat: number | null; lon: number | null; duration: number }[]): string {
  const coordStr = points
    .map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)},${p.alt ?? 0}`)
    .join(" ");
  const dropMarks = drops
    .filter((d) => d.lat !== null && d.lon !== null)
    .map(
      (d, i) => `
    <Placemark>
      <name>WP${i + 1}</name>
      <description>Durasi ${d.duration.toFixed(1)}s</description>
      <Point><coordinates>${(d.lon as number).toFixed(6)},${(d.lat as number).toFixed(6)},0</coordinates></Point>
    </Placemark>`,
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Astra Versa GCS Mission</name>
    ${
      points.length >= 2
        ? `<Placemark>
      <name>Jalur Terbang UAV-016</name>
      <LineString><coordinates>${coordStr}</coordinates></LineString>
    </Placemark>`
        : ""
    }
    ${dropMarks}
  </Document>
</kml>`;
}

export function MapPage() {
  const drone = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const history = useDroneStore((state) => state.history);
  const drops = useDropHistory(lastDrop);
  const { apiUrl } = useBackendUrl();
  const { push: toast } = useToast();

  const [layerMode, setLayerMode] = useState<MapLayerMode>("satellite");
  const [showMission, setShowMission] = useState(true);
  const [missionCollapsed, setMissionCollapsed] = useState(false);
  const [showCamera, setShowCamera] = useState(true);
  const [showAnalysis, setShowAnalysis] = useState(true);
  const [fallbackTrack, setFallbackTrack] = useState<TrackPoint[]>(() => loadTrack());

  const savedPanelsRef = useRef({ mission: true, camera: true, analysis: true });

  const cleanView = !showMission && !showCamera && !showAnalysis;

  const toggleCleanView = useCallback(() => {
    if (!showMission && !showCamera && !showAnalysis) {
      const prev = savedPanelsRef.current;
      setShowMission(prev.mission || true);
      setShowCamera(prev.camera);
      setShowAnalysis(prev.analysis);
    } else {
      savedPanelsRef.current = {
        mission: showMission,
        camera: showCamera,
        analysis: showAnalysis,
      };
      setShowMission(false);
      setShowCamera(false);
      setShowAnalysis(false);
    }
  }, [showMission, showCamera, showAnalysis]);

  // Keyboard shortcut 'H' for Clean View (ignores typing in inputs/textareas)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (el.isContentEditable) return true;
      return Boolean(el.closest("input,textarea,select,[contenteditable='true']"));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "h" && event.key !== "H") return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      toggleCleanView();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleCleanView]);

  const {
    dropBusy,
    dropHold,
    canDrop,
    dropDisabledReason,
    startDropHold,
    cancelDropHold,
  } = useDropHold({ enableSpaceShortcut: true });

  useEffect(() => {
    if (history.length === 0) setFallbackTrack(loadTrack());
  }, [history.length]);

  const points = useMemo<FlightPathPoint[]>(() => {
    const fromHistory = flightPathFromHistory(history);
    if (fromHistory.length > 0) return fromHistory;
    return fallbackTrack
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .map((p) => ({
        lat: p.lat,
        lon: p.lon,
        time: p.time ?? Date.now(),
        alt: p.alt ?? null,
        speed: p.speed ?? null,
      }));
  }, [history, fallbackTrack]);

  const summary = useMemo(() => summarizeFlight(points, history, drops), [points, history, drops]);
  const canExport = points.length > 0 || drops.length > 0;

  const hasDroneGps = Boolean(
    drone &&
      drone.lat !== null &&
      drone.lon !== null &&
      Number.isFinite(drone.lat) &&
      Number.isFinite(drone.lon),
  );
  const weatherCenter = hasDroneGps
    ? { lat: drone!.lat as number, lon: drone!.lon as number }
    : DEFAULT_MAP_CENTER;
  const weather = useWeather(weatherCenter.lat, weatherCenter.lon);

  const handleExport = useCallback(
    (kind: ExportKind) => {
      if (!canExport) {
        toast("Belum ada data rute atau drop untuk diekspor.", "info");
        return;
      }
      if (kind === "pdf") {
        exportFlightPdf(history, drops);
      } else if (kind === "excel") {
        exportFlightExcel(history, drops);
      } else if (kind === "csv") {
        const rows = [["type", "time", "lat", "lon", "alt", "speed", "thrust", "duration"]];
        for (const p of points) {
          rows.push(["route", String(p.time ?? ""), String(p.lat), String(p.lon), String(p.alt ?? ""), String(p.speed ?? ""), "", ""]);
        }
        for (const d of drops) {
          rows.push(["drop", String(d.time ?? ""), String(d.lat ?? ""), String(d.lon ?? ""), "", "", String(d.thrust ?? ""), String(d.duration ?? "")]);
        }
        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
        downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `astra-misi-${Date.now()}.csv`);
      } else if (kind === "json") {
        downloadBlob(
          new Blob([JSON.stringify({ points, drops, summary }, null, 2)], { type: "application/json" }),
          `astra-misi-${Date.now()}.json`,
        );
      } else if (kind === "kml") {
        downloadBlob(
          new Blob([buildKml(points, drops)], { type: "application/vnd.google-earth.kml+xml" }),
          `astra-misi-${Date.now()}.kml`,
        );
      }
      toast(`Data misi berhasil diekspor (${kind.toUpperCase()}).`, "ok");
    },
    [canExport, drops, history, points, summary, toast],
  );

  const deckExpanded = showMission && !missionCollapsed;
  const layoutKey = `${showMission}-${missionCollapsed}-${showCamera}-${showAnalysis}-${layerMode}`;

  return (
    <CommandShell
      contextTitle="Peta & Kamera"
      contextSub="PETA & KAMERA // MISI PENABURAN BENIH · ITENAS BANDUNG"
      mainClassName="command-main--map"
    >
      <div className="mc-tactical-shell">
        {/* Base Layer: 100% Full-Bleed Tactical Leaflet Map */}
        <TacticalMapCanvas
          status={drone}
          points={points}
          drops={drops}
          layerMode={layerMode}
          onToggleLayer={setLayerMode}
          layoutKey={layoutKey}
        />

        {/* Floating HUD Overlay Wrapper (pointer-events: none; interactive panels re-enable pointer-events) */}
        <div className="mc-hud-overlay">
          {/* Top-Center Floating HUD Controls Bar centered in free corridor between cards */}
          <div
            className={`mc-hud-bar-slot${deckExpanded ? " has-deck" : showMission && missionCollapsed ? " has-reopen" : ""}${showCamera ? " has-camera" : ""}`}
          >
            <HudControlsBar
              showMission={showMission}
              showCamera={showCamera}
              showAnalysis={showAnalysis}
              cleanView={cleanView}
              onToggleMission={() => {
                setShowMission((v) => !v);
                setMissionCollapsed(false);
              }}
              onToggleCamera={() => setShowCamera((v) => !v)}
              onToggleAnalysis={() => setShowAnalysis((v) => !v)}
              onToggleCleanView={toggleCleanView}
            />
          </div>

          {/* Left Floating Mission Deck */}
          {showMission ? (
            <MissionDeckPanel
              collapsed={missionCollapsed}
              onToggleCollapse={() => setMissionCollapsed((c) => !c)}
              weather={weather}
              summary={summary}
              pointsCount={points.length}
              dropsCount={drops.length}
              canExport={canExport}
              onExport={handleExport}
              seed={drone?.seed}
              backendOnline={backendOnline}
              canDrop={canDrop}
              dropDisabledReason={dropDisabledReason}
              dropHold={dropHold}
              dropBusy={dropBusy}
              onStartHold={startDropHold}
              onCancelHold={cancelDropHold}
            />
          ) : null}

          {/* Top-Right Floating Live Camera + Avionics HUD */}
          {showCamera ? (
            <LiveCameraPanel
              apiUrl={apiUrl}
              status={drone}
              onHide={() => setShowCamera(false)}
              onNotify={toast}
            />
          ) : null}

          {/* Bottom Floating Route Analysis Drawer */}
          {showAnalysis ? (
            <RouteAnalysisPanel
              points={points}
              drops={drops}
              summary={summary}
              deckExpanded={deckExpanded}
              onHide={() => setShowAnalysis(false)}
            />
          ) : null}
        </div>
      </div>
    </CommandShell>
  );
}
