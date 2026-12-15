import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { Camera, ChevronDown, Maximize2, Power, RefreshCw } from "lucide-react";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { SiteMarker } from "../components/map/SiteMarker";
import { DropMarkers } from "../components/map/DropMarkers";
import { FlightPath } from "../components/map/FlightPath";
import { LineChart } from "../components/charts/LineChart";
import { CommandShell } from "../components/layout/CommandShell";
import { useDropHistory } from "../hooks/useDropHistory";
import { useWeather } from "../hooks/useWeather";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { useToast } from "../components/ui/Toast";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { exportFlightExcel, exportFlightPdf } from "../utils/reports";
import { flightPathFromHistory, summarizeFlight } from "../utils/flight";
import { fmtDateTime, fmtDuration, fmtNumber } from "../utils/format";
import { compassFromDeg, fmtSlotClock, fmtSlotDay, pickCurrentSlot } from "../utils/weather";
import "../styles/map-page.css";

type OpsTab = "chart" | "route" | "drops";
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
        const lat = Number(r.lat); const lon = Number(r.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return { lat, lon, time: Number(r.time) || undefined, alt: r.alt ?? null, speed: r.speed ?? null } as TrackPoint;
      })
      .filter((p): p is TrackPoint => p !== null);
  } catch { return []; }
}

function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return "0 m";
  if (km < 1) return `${fmtNumber(km * 1000, 0)} m`;
  return `${fmtNumber(km, 2)} km`;
}

function windArrowStyle(deg: number | null | undefined): { transform: string } | undefined {
  if (deg == null || !Number.isFinite(deg)) return undefined;
  return { transform: `rotate(${deg}deg)` };
}

function fmtClock(valueMs: number): string {
  return new Date(valueMs).toLocaleTimeString("id-ID", { hour12: false });
}

function fmtCoord5(lat: number | null | undefined, lon: number | null | undefined): string {
  if (lat == null || lon == null) return "--";
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function MapPage() {
  const drone = useDroneStore((state) => state.status);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const history = useDroneStore((state) => state.history);
  const drops = useDropHistory(lastDrop);
  const { apiUrl } = useBackendUrl();
  const { push: toast } = useToast();

  const [tab, setTab] = useState<OpsTab>("chart");
  const [exportOpen, setExportOpen] = useState(false);
  const [map, setMap] = useState<LeafletMap | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const camViewportRef = useRef<HTMLDivElement>(null);
  const camImgRef = useRef<HTMLImageElement>(null);

  const [streamEnabled, setStreamEnabled] = useState(false);
  const [streamKey, setStreamKey] = useState(() => Date.now());
  const [streamStatus, setStreamStatus] = useState<"idle" | "loading" | "live" | "error">("idle");
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [fallbackTrack, setFallbackTrack] = useState<TrackPoint[]>(() => loadTrack());

  useEffect(() => { if (history.length === 0) setFallbackTrack(loadTrack()); }, [history.length]);

  const points = useMemo(() => {
    const fromHistory = flightPathFromHistory(history);
    if (fromHistory.length > 0) return fromHistory;
    return fallbackTrack
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .map((p) => ({ lat: p.lat, lon: p.lon, time: p.time ?? Date.now(), alt: p.alt ?? null, speed: p.speed ?? null }));
  }, [history, fallbackTrack]);

  const summary = useMemo(() => summarizeFlight(points, history, drops), [points, history, drops]);
  const labels = useMemo(
    () => points.map((point) => new Date(point.time).toLocaleTimeString("id-ID", { hour12: false })),
    [points],
  );

  const center = drone && drone.lat !== null && drone.lon !== null ? { lat: drone.lat, lon: drone.lon } : null;
  const mapCenter = center ?? DEFAULT_MAP_CENTER;
  const weather = useWeather(mapCenter.lat, mapCenter.lon);
  const currentWeather = pickCurrentSlot(weather.slots);
  const canExport = points.length > 0 || drops.length > 0;

  const coordText = center
    ? <>{center.lat.toFixed(5)}, {center.lon.toFixed(5)} &middot; {drone?.alt != null ? `${fmtNumber(drone.alt, 0)} m` : "-- m"}</>
    : <>{DEFAULT_MAP_CENTER.lat.toFixed(5)}, {DEFAULT_MAP_CENTER.lon.toFixed(5)} &middot; -- m</>;
  const liveBadge = drone ? (drone.armed ? "LIVE" : "STANDBY") : "MENUNGGU";

  useEffect(() => {
    const onChange = () => {
      window.setTimeout(() => map?.invalidateSize(), 60);
      window.setTimeout(() => map?.invalidateSize(), 220);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [map]);

  useEffect(() => {
    const node = frameRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => { map?.invalidateSize(); });
    });
    ro.observe(node);
    return () => { window.cancelAnimationFrame(raf); ro.disconnect(); };
  }, [map]);

  useEffect(() => {
    if (!exportOpen) return;
    const onPointerDown = (event: MouseEvent) => { if (!exportRef.current?.contains(event.target as Node)) setExportOpen(false); };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setExportOpen(false); };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("mousedown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [exportOpen]);

  useEffect(() => {
    if (streamEnabled) setStreamStatus("loading");
    else { setStreamStatus("idle"); setImgSize(null); }
  }, [streamEnabled, streamKey]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) { void document.exitFullscreen?.().catch(() => undefined); return; }
    void frameRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  const runExport = (kind: "pdf" | "excel") => {
    if (!canExport) return;
    if (kind === "pdf") exportFlightPdf(history, drops);
    else exportFlightExcel(history, drops);
    setExportOpen(false);
  };

  const exportCsv = () => {
    const rows = [["type","time","lat","lon","alt","speed","thrust","duration"]];
    for (const p of points) rows.push(["route", String(p.time ?? ""), String(p.lat), String(p.lon), String(p.alt ?? ""), String(p.speed ?? ""), "", ""]);
    for (const d of drops) rows.push(["drop", String(d.time ?? ""), String(d.lat ?? ""), String(d.lon ?? ""), "", "", String(d.thrust ?? ""), String(d.duration ?? "")]);
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `astra-rute-drop-${Date.now()}.csv`);
    setExportOpen(false);
  };

  const exportJson = () => {
    downloadBlob(new Blob([JSON.stringify({ points, drops, summary }, null, 2)], { type: "application/json" }), `astra-rute-drop-${Date.now()}.json`);
    setExportOpen(false);
  };

  const streamSrc = `${apiUrl.replace(/\/$/, "")}/video?t=${streamKey}`;

  const handleSnapshot = () => {
    const img = camImgRef.current;
    if (!img || !streamEnabled || streamStatus !== "live") return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width || 1280;
      canvas.height = img.naturalHeight || img.height || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no-canvas");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = data; a.download = `astra-versa-snapshot-${Date.now()}.png`; a.click();
    } catch {
      toast("Snapshot gagal (stream mungkin terblokir CORS/tainted canvas).", "error");
    }
  };

  const toggleCameraFullscreen = () => {
    const el = camViewportRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) { void document.exitFullscreen?.().catch(() => undefined); return; }
    void el.requestFullscreen?.().catch(() => undefined);
  };

  const windDir = currentWeather ? currentWeather.wd ?? compassFromDeg(currentWeather.wd_deg) ?? "--" : "--";
  const windSpeed = currentWeather?.ws == null ? "--" : `${fmtNumber(currentWeather.ws, 1)} km/jam`;
  const windDisplay = currentWeather?.ws == null ? "--" : windDir === "--" ? windSpeed : `${windSpeed} ${windDir}`;
  const locationName = [weather.location?.desa, weather.location?.kecamatan, weather.location?.kotkab].filter(Boolean).join(", ") || "ITENAS Bandung";
  const weatherDesc = currentWeather?.weather_desc ?? "--";
  const weatherTempValue = currentWeather?.t == null ? null : fmtNumber(currentWeather.t, 0);
  const weatherUpdateDay = currentWeather ? fmtSlotDay(currentWeather) : "--";

  const routeRows = [...history].reverse().slice(0, 4);
  const dropRows = [...drops].reverse().slice(0, 4);

  const camBadge = !streamEnabled
    ? { cls: "is-muted", text: "STREAM NONAKTIF" }
    : streamStatus === "live"
      ? { cls: "is-ok", text: "STREAM AKTIF" }
      : streamStatus === "loading"
        ? { cls: "is-warn", text: "MENGHUBUNGKAN" }
        : { cls: "is-bad", text: "STREAM TERPUTUS" };

  const camResolution = imgSize ? `${imgSize.w}x${imgSize.h}` : "MJPEG Live";

  return (
    <CommandShell contextTitle="Peta & Kamera" contextSub="Peta Operasi & Visual Live UAV">
      <div className="map-cam-page">
        <div className="map-cam-top">
          <section className="mc-card mc-map-card" aria-label="Peta operasi">
            <div className="mc-card-head mc-card-head-3">
              <div className="mc-head-left" />
              <h2>Peta Operasi</h2>
              <div className="mc-head-right">
                <span className={`mc-badge ${drone ? (drone.armed ? "is-ok" : "is-warn") : "is-muted"}`}>&bull; {liveBadge} | {coordText}</span>
              </div>
            </div>
            <div className="mc-map-body">
              <div className="map-ops-frame" ref={frameRef}>
                <DroneMap center={mapCenter} zoom={16} className="map-ops-canvas" showScale zoomControl={false} onMapReady={setMap}>
                  <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
                  {center ? <DroneMarker lat={center.lat} lon={center.lon} heading={drone?.yaw ?? null} /> : null}
                  <FlightPath points={points} color="#6f8f72" />
                  <DropMarkers drops={drops} />
                </DroneMap>
                <div className="map-ops-float map-ops-controls" aria-label="Kontrol peta">
                  <div className="map-ops-zoom">
                    <button type="button" className="map-ops-control-btn" onClick={() => map?.zoomIn()} aria-label="Perbesar peta">+</button>
                    <button type="button" className="map-ops-control-btn" onClick={() => map?.zoomOut()} aria-label="Perkecil peta">-</button>
                  </div>
                  <div className="map-ops-fullscreen">
                    <button type="button" className="map-ops-control-btn" onClick={toggleFullscreen} aria-label="Layar penuh peta" title="Layar penuh peta">
                      {"\u2922"}
                    </button>
                  </div>
                </div>
                <div className="map-ops-float map-ops-legend" aria-label="Legenda peta">
                  <span><i className="leg-route" />Jalur Terbang</span>
                  <span><i className="leg-drop" />Titik Drop</span>
                  <span><i className="leg-home" />Home Base</span>
                </div>
              </div>
            </div>
          </section>

          <section className="mc-card mc-cam-card" aria-label="Live kamera UAV">
            <div className="mc-card-head mc-card-head-3 mc-card-head--camera">
              <div className="mc-head-left">
                <span className={`mc-badge ${camBadge.cls}`}>&bull; {streamStatus === "live" ? "AKTIF" : streamStatus === "loading" ? "MENGHUBUNGKAN" : streamStatus === "error" ? "TERPUTUS" : "NONAKTIF"}</span>
              </div>
              <h2>Live Kamera UAV</h2>
              <div className="mc-head-right">
                <div className="mc-cam-actions">
                  <button type="button" className={`mc-btn mc-btn-toggle ${streamEnabled ? "is-on" : ""}`} onClick={() => setStreamEnabled((v) => !v)} title={streamEnabled ? "Matikan kamera" : "Nyalakan kamera"}>
                    <Power size={12} />
                    <span>{streamEnabled ? "ON" : "OFF"}</span>
                  </button>
                  <button type="button" className="mc-btn" onClick={handleSnapshot} disabled={!streamEnabled || streamStatus !== "live"} title="Ambil snapshot">
                    <Camera size={12} />
                    <span>Snapshot</span>
                  </button>
                  <button type="button" className="mc-btn mc-btn-icon" onClick={() => { setImgSize(null); setStreamStatus("loading"); setStreamKey(Date.now()); }} disabled={!streamEnabled} title="Muat Ulang Stream" aria-label="Muat Ulang Stream">
                    <RefreshCw size={12} />
                  </button>
                  <button type="button" className="mc-btn mc-btn-icon" onClick={toggleCameraFullscreen} title="Layar Penuh" aria-label="Layar Penuh">
                    <Maximize2 size={12} />
                  </button>
                </div>
              </div>
            </div>
            <div className="mc-cam-viewport" ref={camViewportRef}>
              {!streamEnabled ? (
                <div className="mc-cam-standby">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M16 16v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34" />
                    <path d="m2 2 20 20" /><path d="m22 7-5 3.5 5 3.5V7Z" />
                  </svg>
                  <p>Stream kamera dimatikan</p>
                  <button type="button" className="mc-btn mc-btn-primary" onClick={() => { setStreamKey(Date.now()); setStreamEnabled(true); }}>Nyalakan Kamera</button>
                </div>
              ) : (
                <>
                  {streamStatus === "error" ? (
                    <div className="mc-cam-standby">
                      <p>Stream kamera belum terhubung (endpoint /video)</p>
                      <button type="button" className="mc-btn mc-btn-primary" onClick={() => { setImgSize(null); setStreamStatus("loading"); setStreamKey(Date.now()); }}>Coba Hubungkan Ulang</button>
                    </div>
                  ) : null}
                  <img
                    ref={camImgRef}
                    src={streamSrc}
                    alt="Live kamera UAV"
                    className={`mc-cam-img ${streamStatus === "error" ? "is-hidden" : ""}`}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
                      setStreamStatus("live");
                    }}
                    onError={() => { setStreamStatus("error"); setImgSize(null); }}
                  />
                  {streamStatus !== "error" ? (
                    <>
                      <div className="mc-hud mc-hud-tl">ALT: {drone?.alt == null ? "--" : `${fmtNumber(drone.alt, 0)} m`}</div>
                      <div className="mc-hud mc-hud-tr">SPD: {drone?.speed == null ? "--" : `${fmtNumber(drone.speed, 1)} m/s`}</div>
                      <div className="mc-hud mc-hud-bl">HDG: {drone?.yaw == null ? "--" : <>{fmtNumber(drone.yaw, 0)}&deg;</>}</div>
                      <div className="mc-hud mc-hud-br">{camResolution}</div>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </section>
        </div>

        <div className="map-cam-bottom">
          <section className="mc-card" aria-label="Ringkasan misi">
            <div className="mc-card-head mc-card-head-3">
              <div className="mc-head-left" />
              <h2>Ringkasan Misi</h2>
              <div className="mc-head-right">
                <div className="map-ops-export" ref={exportRef}>
                  <button type="button" className="mc-btn" aria-haspopup="menu" aria-expanded={exportOpen} onClick={() => setExportOpen((v) => !v)}><span>Ekspor</span><ChevronDown size={13} /></button>
                  {exportOpen ? (
                    <div className="map-ops-export-menu" role="menu" aria-label="Ekspor data misi">
                      <button type="button" role="menuitem" onClick={() => runExport("pdf")} disabled={!canExport}>Ekspor PDF</button>
                      <button type="button" role="menuitem" onClick={() => runExport("excel")} disabled={!canExport}>Ekspor Excel</button>
                      <button type="button" role="menuitem" onClick={exportCsv} disabled={!canExport}>Ekspor CSV</button>
                      <button type="button" role="menuitem" onClick={exportJson} disabled={!canExport}>Ekspor JSON</button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="mc-summary-grid">
              <div className="map-ops-metric"><span>Titik Rute</span><strong>{fmtNumber(points.length, 0)}</strong></div>
              <div className="map-ops-metric"><span>Jarak Total</span><strong>{points.length > 1 ? formatDistanceKm(summary.distance_km) : "--"}</strong></div>
              <div className="map-ops-metric"><span>Jumlah Drop</span><strong>{fmtNumber(drops.length, 0)}</strong></div>
              <div className="map-ops-metric"><span>Altitude Maks</span><strong>{summary.max_alt == null ? "--" : `${fmtNumber(summary.max_alt, 0)} m`}</strong></div>
            </div>
          </section>

          <section className="mc-card mc-analysis-card" aria-label="Analisis dan log rute">
            <div className="mc-card-head mc-card-head-3">
              <div className="mc-head-left" />
              <h2>Analisis &amp; Log Rute</h2>
              <div className="mc-head-right">
                <span className="mc-head-note">Durasi <b>{summary.duration_s > 0 ? fmtDuration(summary.duration_s) : "--"}</b></span>
              </div>
            </div>
            <div className="map-ops-tabs" role="tablist" aria-label="Analisis rute">
              <button type="button" role="tab" aria-selected={tab === "chart"} className={`map-ops-tab ${tab === "chart" ? "active" : ""}`} onClick={() => setTab("chart")}>Grafik Profil</button>
              <button type="button" role="tab" aria-selected={tab === "route"} className={`map-ops-tab ${tab === "route" ? "active" : ""}`} onClick={() => setTab("route")}>Tabel Rute</button>
              <button type="button" role="tab" aria-selected={tab === "drops"} className={`map-ops-tab ${tab === "drops" ? "active" : ""}`} onClick={() => setTab("drops")}>Titik Drop</button>
            </div>
            <div className="map-ops-analysis-body mc-analysis-body">
              {tab === "chart" ? (
                <div className="map-ops-chart-wrap">
                  <LineChart
                    series={[
                      { label: "Ketinggian (m)", color: "#6f8f72", values: points.map((p) => p.alt) },
                      { label: "Kecepatan (m/s)", color: "#c96a4b", values: points.map((p) => p.speed) },
                    ]}
                    labels={labels}
                    height="100%"
                    format={(value) => fmtNumber(value, 1)}
                    fill
                  />
                </div>
              ) : null}
              {tab === "route" ? (
                routeRows.length === 0 ? <div className="map-ops-empty">Belum ada sampel rute.</div> : (
                  <div className="map-ops-table-wrap">
                    <table className="map-ops-table">
                      <thead><tr><th>Waktu</th><th>Koordinat</th><th>Alt</th><th>Speed</th></tr></thead>
                      <tbody>
                        {routeRows.map((sample) => (
                          <tr key={`${sample.time}-${sample.lat}-${sample.lon}`}>
                            <td title={fmtDateTime(sample.time / 1000)}>{fmtClock(sample.time)}</td>
                            <td title={fmtCoord5(sample.lat, sample.lon)}>{fmtCoord5(sample.lat, sample.lon)}</td>
                            <td>{sample.alt == null ? "--" : `${fmtNumber(sample.alt, 1)} m`}</td>
                            <td>{sample.speed == null ? "--" : `${fmtNumber(sample.speed, 1)} m/s`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}
              {tab === "drops" ? (
                dropRows.length === 0 ? <div className="map-ops-empty">Belum ada titik drop tercatat.</div> : (
                  <div className="map-ops-table-wrap">
                    <table className="map-ops-table">
                      <thead><tr><th>Waktu</th><th>Koordinat</th><th>Thrust</th><th>Durasi</th></tr></thead>
                      <tbody>
                        {dropRows.map((drop) => (
                          <tr key={`${drop.time}-${drop.lat}-${drop.lon}`}>
                            <td title={fmtDateTime(drop.time)}>{fmtClock(drop.time * 1000)}</td>
                            <td title={fmtCoord5(drop.lat, drop.lon)}>{fmtCoord5(drop.lat, drop.lon)}</td>
                            <td>{drop.thrust == null ? "--" : `${fmtNumber(drop.thrust, 0)}%`}</td>
                            <td>{drop.duration == null ? "--" : `${fmtNumber(drop.duration, 1)} s`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}
            </div>
          </section>

          <section className="mc-card mc-weather-card" aria-label="Cuaca lokasi">
            <div className="mc-card-head mc-card-head-3">
              <div className="mc-head-left" />
              <h2>Cuaca Lokasi</h2>
              <div className="mc-head-right">
                <span className="mc-badge is-neutral">&bull; BMKG</span>
              </div>
            </div>
            <div className="map-ops-weather-body mc-weather-body">
              {weather.status === "loading" && !currentWeather ? <p className="map-ops-muted">Memuat data cuaca...</p> : null}
              {weather.status === "error" && !currentWeather ? <p className="map-ops-error">{weather.error ?? "Gagal memuat cuaca."}</p> : null}
              {currentWeather ? (
                <>
                  <div className="map-ops-weather-main">
                    {currentWeather.image ? <img src={currentWeather.image} alt={currentWeather.weather_desc ?? "Cuaca"} loading="lazy" /> : <div className="map-ops-weather-icon-fallback" aria-hidden="true">{"\u2601"}</div>}
                    <div>
                      <strong>{weatherTempValue == null ? "--" : <>{weatherTempValue}&deg;C</>}</strong>
                      <p>{weatherDesc}</p>
                      <small>Update {currentWeather ? <>{fmtSlotClock(currentWeather)} WIB &middot; {weatherUpdateDay}</> : "--"}</small>
                    </div>
                  </div>
                  <div className="map-ops-weather-grid mc-weather-grid">
                    <div><span>Angin</span><b>{windArrowStyle(currentWeather.wd_deg) ? <span className="map-ops-wind-arrow" style={windArrowStyle(currentWeather.wd_deg)}>{"\u2191"}</span> : null}{windDisplay}</b></div>
                    <div><span>Kelembaban</span><b>{currentWeather.hu == null ? "--" : `${fmtNumber(currentWeather.hu, 0)}%`}</b></div>
                    <div><span>Lokasi</span><b>{locationName || "--"}</b></div>
                  </div>
                  {weather.status === "error" && weather.error ? <p className="map-ops-error mc-weather-inline-err">{weather.error}</p> : null}
                </>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </CommandShell>
  );
}
