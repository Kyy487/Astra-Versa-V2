import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CommandShell } from "../components/layout/CommandShell";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { SiteMarker } from "../components/map/SiteMarker";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDropHistory } from "../hooks/useDropHistory";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import type { DropRecord, ThrusterStopResponse } from "../types";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { fmtClock, fmtCoord } from "../utils/format";
import { assessSlot, compassFromDeg, fmtSlotClock, fmtSlotDay, pickCurrentSlot } from "../utils/weather";

const DROP_CFG_KEY = "astra.drop.config.v1";

function readSeedsPerDrop(): number {
  try {
    const raw = localStorage.getItem(DROP_CFG_KEY);
    if (!raw) return 1;
    const parsed = JSON.parse(raw) as { seeds_per_drop?: unknown };
    const n = Number(parsed?.seeds_per_drop);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 1;
  } catch {
    return 1;
  }
}

type IconName =
  | "alert"
  | "battery"
  | "camera"
  | "close"
  | "compass"
  | "drop"
  | "location"
  | "motor"
  | "satellite"
  | "seed"
  | "signal"
  | "stop"
  | "wind";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    alert: (
      <>
        <path d="M12 3 2.8 20h18.4L12 3Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
    battery: (
      <>
        <rect x="3" y="7" width="16" height="10" rx="2" />
        <path d="M21 10v4M7 10v4" />
      </>
    ),
    camera: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <circle cx="12" cy="12.5" r="3.5" />
        <path d="m8 6 1-2h6l1 2" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15 9-2 6-4-4 6-2Z" />
      </>
    ),
    drop: <path d="M12 2s6 7 6 12a6 6 0 0 1-12 0c0-5 6-12 6-12Z" />,
    location: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    motor: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v6M12 16v6M2 12h6M16 12h6" />
      </>
    ),
    satellite: (
      <>
        <path d="m7 17-4 4M14 10l7-7M16 2l6 6M2 16l6 6M9 8l7 7-4 4-7-7 4-4Z" />
        <path d="M12 12 9 9" />
      </>
    ),
    seed: (
      <>
        <path d="M19 4C11 4 5 9 5 16c7 0 12-5 14-12Z" />
        <path d="M5 20c2-6 6-9 11-12" />
      </>
    ),
    signal: (
      <>
        <path d="M4 18h2M9 14h2v4H9zM14 10h2v8h-2zM19 6h2v12h-2z" />
      </>
    ),
    stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
    wind: (
      <>
        <path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a2 2 0 1 1-2 2M3 16h8" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}

type Tone = "online" | "warning" | "danger" | "unknown";

function Status({ tone = "unknown", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`status ${tone}`}>
      <i />
      {children}
    </span>
  );
}

function Value({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="value">
      <span>{label}</span>
      <strong>
        {value}
        {unit && value !== "--" ? <small> {unit}</small> : null}
      </strong>
    </div>
  );
}

function numberText(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "--";
  return value.toFixed(digits);
}

function intText(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "--";
  return String(Math.round(value));
}

function clampPercent(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

type CamState = "idle" | "connecting" | "live" | "error";

export function DashboardPage() {
  const status = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const error = useDroneStore((state) => state.error);
  const client = useDroneStore((state) => state.client);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const send = useDroneStore((state) => state.send);
  const backend = useBackendUrl();
  const drops = useDropHistory(lastDrop);

  const [modal, setModal] = useState<null | "stop">(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [camState, setCamState] = useState<CamState>("idle");
  const [camKey, setCamKey] = useState(0);
  const [dropHold, setDropHold] = useState(0);
  const dropHoldRef = useRef<number | null>(null);
  const dropHoldStartRef = useRef(0);
  const dropTriggeredRef = useRef(false);
  const busyRef = useRef<string | null>(null);

  const battery = status?.battery;
  const seed = status?.seed;
  const motors = status?.motors;
  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const mapCenter = center ?? DEFAULT_MAP_CENTER;
  const weather = useWeather(mapCenter.lat, mapCenter.lon);
  const currentWeather = pickCurrentSlot(weather.slots);
  const risk = assessSlot(currentWeather);
  const place = weather.location;
  const weatherLabel = place
    ? `${place.desa || place.kecamatan || place.kotkab || "Lokasi"}${weather.source === "default" ? " (default ITENAS)" : ""}`
    : "ITENAS Bandung (default)";

  const batteryPercent = battery?.remaining_percent ?? null;
  const seedRemaining = seed?.remaining ?? null;
  const seedLoaded = seed?.loaded ?? null;
  const seedDropped = seed?.dropped ?? null;
  const seedPercent =
    seedLoaded !== null && seedLoaded > 0 && seedRemaining !== null
      ? clampPercent((seedRemaining / seedLoaded) * 100)
      : 0;
  const satellitesText = status?.satellites == null ? "--" : intText(status.satellites);
  const seedBadgeTone: Tone = !seed || seedLoaded == null ? "unknown" : (seedRemaining ?? 0) > 0 ? "online" : "danger";
  const seedBadgeLabel = !seed || seedLoaded == null ? "TIDAK ADA DATA" : (seedRemaining ?? 0) > 0 ? "TERISI" : "KOSONG";
  const lastDropRecord = lastDrop ?? (drops.length > 0 ? drops[drops.length - 1] : null);
  const lastDropClock = lastDropRecord ? `${fmtClock(lastDropRecord.time)} WIB` : "--";
  const recentDrops = useMemo(() => [...drops].sort((a, b) => b.time - a.time).slice(0, 3), [drops]);
  const seedsPerDrop = readSeedsPerDrop();
  const camStatusLabel = camState === "live" ? "LIVE" : camState === "connecting" ? "CONNECTING" : camState === "error" ? "ERROR" : "IDLE";
  const videoSrc = `${backend.apiUrl.replace(/\/$/, "")}/video${camKey ? `?retry=${camKey}` : ""}`;
  const avgSpeedText = status?.avg_speed == null ? "--" : `${numberText(status.avg_speed, 1)} m/s`;
  const avgCurrentText = battery?.avg_current == null ? "--" : `${numberText(battery.avg_current, 1)} A`;
  const activePowerW = status?.voltage != null && status?.current != null ? `${Math.round(status.voltage * status.current)} W` : "--";
  const pitchDeg = status?.pitch ?? null;
  const rollDeg = status?.roll ?? null;
  const yawDeg = status?.yaw ?? null;
  const pitchText = pitchDeg == null ? "--" : `${numberText(pitchDeg, 1)}°`;
  const rollText = rollDeg == null ? "--" : `${numberText(rollDeg, 1)}°`;
  const yawDir = (() => {
    if (yawDeg == null || !Number.isFinite(yawDeg)) return null;
    const dirs = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"] as const;
    const normalized = ((yawDeg % 360) + 360) % 360;
    return dirs[Math.round(normalized / 45) % 8];
  })();
  const headingText = yawDeg == null ? "--" : `${numberText(yawDeg, 0)}°${yawDir ? ` · ${yawDir}` : ""}`;
  const weatherTone: Tone = !currentWeather ? "unknown" : risk.level === "ok" ? "online" : risk.level === "warn" ? "warning" : "danger";
  const weatherRiskText = !currentWeather ? "--" : risk.level === "ok" ? "KONDUSIF" : risk.level === "warn" ? "WASPADA" : "BERISIKO";
  const windDir = currentWeather ? currentWeather.wd ?? compassFromDeg(currentWeather.wd_deg) ?? "--" : "--";
  const windArrowDeg = currentWeather?.wd_deg ?? null;
  const windSpeedText = currentWeather?.ws == null ? "--" : `${currentWeather.ws} km/jam`;
  const canDrop = !busy && !!client && backendOnline && !!status?.armed && (seedRemaining ?? 0) > 0;
  const dropDisabledReason = !client || !backendOnline
    ? "Backend/MQTT offline"
    : !status?.armed
      ? "Drone belum armed"
      : (seedRemaining ?? 0) <= 0
        ? "Benih habis"
        : busy
          ? "Perintah sedang diproses"
          : "";
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const cancelDropHold = useCallback(() => {
    if (dropHoldRef.current !== null) {
      window.clearInterval(dropHoldRef.current);
      dropHoldRef.current = null;
    }
    dropHoldStartRef.current = 0;
    dropTriggeredRef.current = false;
    setDropHold(0);
  }, []);

  useEffect(() => {
    if (!modal && !camOn) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busy) return;
      setModal(null);
      setCamOn(false);
      setCamState("idle");
      cancelDropHold();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, camOn, busy, cancelDropHold]);

  function notify(message: string) {
    setToast(message);
  }

  function openCamera() {
    setCamKey((value) => value + 1);
    setCamOn(true);
    setCamState("connecting");
  }

  function closeCamera() {
    setCamOn(false);
    setCamState("idle");
  }

  async function runAction(kind: "drop" | "stop") {
    if (busyRef.current) return;
    if (kind === "drop" && (!client || !backendOnline || !status?.armed || (seedRemaining ?? 0) <= 0)) return;
    busyRef.current = kind;
    setBusy(kind);
    try {
      if (kind === "drop") {
        await send<DropRecord>("drop");
        notify("Perintah drop terkirim");
      } else {
        const result = await send<ThrusterStopResponse>("thruster-stop");
        notify(result.stopped ? "Perintah stop thruster terkirim" : "Thruster sudah berhenti");
      }
      setModal(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err));
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  function startDropHold() {
    if (!canDrop || dropHoldRef.current !== null) return;
    dropTriggeredRef.current = false;
    dropHoldStartRef.current = performance.now();
    setDropHold(0.01);
    dropHoldRef.current = window.setInterval(() => {
      const elapsed = performance.now() - dropHoldStartRef.current;
      const progress = Math.min(1, elapsed / 1500);
      setDropHold(progress);
      if (progress >= 1 && !dropTriggeredRef.current) {
        dropTriggeredRef.current = true;
        cancelDropHold();
        void runAction("drop");
      }
    }, 30);
  }

  useEffect(() => {
    if (canDrop) return;
    cancelDropHold();
  }, [canDrop, cancelDropHold]);

  function scrollToMap() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("overview-map")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    });
  }

  return (
    <CommandShell contextTitle="Overview" contextSub="Telemetri & Kontrol Utama" mainClassName="command-main--overview">
      <section className="overview-bento" aria-label="Overview drone">
        <div className="overview-col overview-col-left">
          <article className="cockpit-panel overview-card nav-card">
            <div className="panel-head panel-head-3">
              <span className="panel-head-spacer" aria-hidden="true" />
              <h2>Navigasi &amp; Kinematika</h2>
              <span className="panel-head-spacer" aria-hidden="true" />
            </div>
            <div className="nav-grid">
              <div className="nav-metric"><span>Mode Terbang</span><strong>{status?.mode ?? "--"}</strong></div>
              <div className="nav-metric"><span>Satelit</span><strong>{satellitesText}</strong></div>
              <div className="nav-metric"><span>Ketinggian</span><strong>{status?.alt == null ? "--" : `${numberText(status.alt, 1)} m`}</strong></div>
              <div className="nav-metric"><span>Kecepatan</span><strong>{status?.speed == null ? "--" : `${numberText(status.speed, 1)} m/s`}</strong></div>
            </div>
          </article>

          <article className="cockpit-panel overview-card payload-panel">
            <div className="panel-head panel-head-3">
              <div className="panel-head-side panel-head-side-left">
                <Status tone={seedBadgeTone}>{seedBadgeLabel}</Status>
              </div>
              <h2>Benih &amp; Dropper</h2>
              <div className="panel-head-side panel-head-side-right">
                <Link className="module-detail-link" to="/drop">↗ Detail</Link>
              </div>
            </div>
            <div className="payload-main">
              <div className="seed-ring" style={{ background: `conic-gradient(var(--green) 0 ${seedPercent}%, var(--soft-2) ${seedPercent}% 100%)` }}>
                <span><Icon name="seed" size={22} /></span>
              </div>
              <div className="payload-main-copy">
                <span className="payload-main-label">SISA BENIH</span>
                <strong className="payload-main-value">{seedRemaining == null ? "--" : intText(seedRemaining)} <small>butir tersisa</small></strong>
              </div>
            </div>
            <div className="payload-stats">
              <Value label="DIMUAT" value={seedLoaded == null ? "--" : intText(seedLoaded)} />
              <Value label="DIJATUHKAN" value={seedDropped == null ? "--" : intText(seedDropped)} />
              <Value label="DROP TERAKHIR" value={lastDropClock} />
            </div>
            <div className="payload-progress" aria-label="Progress benih tersisa">
              <i style={{ width: `${seedPercent}%` }} />
            </div>

            <div className="drop-history-mini">
              <div className="drop-history-mini-head">
                <span className="drop-history-mini-title">Riwayat Drop Terakhir</span>
                <span className="drop-history-mini-meta">3 TERBARU</span>
              </div>
              {recentDrops.length > 0 ? (
                <ul className="drop-history-mini-list">
                  {recentDrops.map((drop, idx) => (
                    <li key={`${drop.time}-${idx}`} className="drop-history-mini-row">
                      <span className="drop-history-mini-main">
                        #{drops.length - idx} &middot; {fmtClock(drop.time)} &middot; {fmtCoord(drop.lat, drop.lon, 5)} &middot; {seedsPerDrop} butir
                      </span>
                      <span className="drop-history-pill is-ok">Sukses</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="drop-history-mini-empty">Belum ada riwayat drop pada sesi ini.</div>
              )}
            </div>
          </article>
        </div>

        <div className="overview-col overview-col-center">
          <article className="cockpit-panel overview-card blueprint-card">
            <div className="panel-head panel-head-3">
              <span className="panel-head-spacer" aria-hidden="true" />
              <h2>Drone Blueprint Canvas</h2>
              <div className="panel-head-side panel-head-side-right">
                <span className="blueprint-tag">QUAD-X</span>
                <span className="blueprint-tag">MAVLINK</span>
              </div>
            </div>
            <div className="blueprint-canvas">
              <div className="blueprint-grid" aria-hidden="true" />
              <svg className="blueprint-radar" viewBox="0 0 420 260" aria-hidden="true">
                <circle cx="210" cy="136" r="34" fill="none" stroke="var(--blueprint-stroke-1, rgba(111,143,114,0.14))" strokeWidth="1" />
                <circle cx="210" cy="136" r="72" fill="none" stroke="var(--blueprint-stroke-2, rgba(111,143,114,0.12))" strokeWidth="1" />
                <circle cx="210" cy="136" r="112" fill="none" stroke="var(--blueprint-stroke-3, rgba(111,143,114,0.09))" strokeWidth="1" />
                <line x1="210" y1="16" x2="210" y2="248" stroke="var(--blueprint-stroke-2, rgba(111,143,114,0.10))" strokeWidth="1" />
                <line x1="56" y1="136" x2="364" y2="136" stroke="var(--blueprint-stroke-2, rgba(111,143,114,0.10))" strokeWidth="1" />
                <line x1="114" y1="52" x2="306" y2="220" stroke="var(--blueprint-stroke-3, rgba(111,143,114,0.06))" strokeWidth="1" />
                <line x1="306" y1="52" x2="114" y2="220" stroke="var(--blueprint-stroke-3, rgba(111,143,114,0.06))" strokeWidth="1" />
              </svg>
              <div className="blueprint-corner blueprint-corner-tl">
                <span>LAT {mapCenter.lat.toFixed(5)}</span>
                <span>LON {mapCenter.lon.toFixed(5)}</span>
              </div>

              <div className="hero-drone-wrap">
                <img
                  className="hero-drone"
                  src="/assets/operator-drone.png"
                  alt="Drone operasional penebar benih"
                  width={740}
                  height={432}
                  loading="eager"
                  decoding="async"
                />
                <div className="hero-hotspots" aria-label="Akses cepat komponen">
                  <Link className="hero-hotspot hotspot-battery" to="/battery"><span className="hotspot-dot" aria-hidden="true" />Baterai <span aria-hidden="true">↗</span></Link>
                  <Link className="hero-hotspot hotspot-motor" to="/thruster"><span className="hotspot-dot" aria-hidden="true" />Motor <span aria-hidden="true">↗</span></Link>
                  <Link className="hero-hotspot hotspot-hopper" to="/drop"><span className="hotspot-dot" aria-hidden="true" />Hopper Benih <span aria-hidden="true">↗</span></Link>
                </div>
              </div>
            </div>
          </article>

          <article className="cockpit-panel overview-card system-panel">
            <div className="panel-head panel-head-3">
              <span className="panel-head-spacer" aria-hidden="true" />
              <h2>Attitude IMU &amp; Kontrol Aktuator</h2>
              <span className="panel-head-spacer" aria-hidden="true" />
            </div>

            <div className="control-layout control-layout-primary">
              <div className="control-tile attitude-tile">
                <div className="attitude-main">
                  <div className="attitude-copy">
                    <span>PITCH</span>
                    <strong>{pitchText}</strong>
                  </div>
                  <div className="attitude-visual" aria-hidden="true">
                    <svg viewBox="0 0 64 40" className="attitude-svg">
                      <line x1="10" y1="20" x2="54" y2="20" stroke="var(--attitude-axis, #dbe5dc)" strokeWidth="1.2" />
                      <line x1="32" y1="10" x2="32" y2="30" stroke="var(--attitude-axis-soft, #eef2ef)" strokeWidth="1" />
                      <g style={{ transform: `rotate(${pitchDeg ?? 0}deg)`, transformOrigin: "32px 20px", transition: "transform 180ms ease-out" }}>
                        <line x1="14" y1="20" x2="50" y2="20" stroke="#6f8f72" strokeWidth="2.4" strokeLinecap="round" />
                        <line x1="14" y1="20" x2="18" y2="16" stroke="#6f8f72" strokeWidth="1.6" strokeLinecap="round" />
                        <line x1="14" y1="20" x2="18" y2="24" stroke="#6f8f72" strokeWidth="1.6" strokeLinecap="round" />
                        <line x1="50" y1="20" x2="46" y2="16" stroke="#6f8f72" strokeWidth="1.6" strokeLinecap="round" />
                        <line x1="50" y1="20" x2="46" y2="24" stroke="#6f8f72" strokeWidth="1.6" strokeLinecap="round" />
                        <circle cx="32" cy="20" r="2.2" fill="#6f8f72" />
                      </g>
                    </svg>
                  </div>
                </div>
                <small>Kemiringan depan/belakang</small>
              </div>
              <div className="control-tile attitude-tile">
                <div className="attitude-main">
                  <div className="attitude-copy">
                    <span>ROLL</span>
                    <strong>{rollText}</strong>
                  </div>
                  <div className="attitude-visual" aria-hidden="true">
                    <svg viewBox="0 0 64 40" className="attitude-svg">
                      <path d="M16 28 Q32 14 48 28" fill="none" stroke="var(--attitude-axis, #dbe5dc)" strokeWidth="1.2" />
                      <g style={{ transform: `rotate(${rollDeg ?? 0}deg)`, transformOrigin: "32px 22px", transition: "transform 180ms ease-out" }}>
                        <line x1="14" y1="22" x2="50" y2="22" stroke="#6f8f72" strokeWidth="2.2" strokeLinecap="round" />
                        <line x1="18" y1="22" x2="18" y2="27" stroke="#6f8f72" strokeWidth="1.8" strokeLinecap="round" />
                        <line x1="46" y1="22" x2="46" y2="27" stroke="#6f8f72" strokeWidth="1.8" strokeLinecap="round" />
                        <circle cx="32" cy="22" r="2.1" fill="#6f8f72" />
                      </g>
                    </svg>
                  </div>
                </div>
                <small>Kemiringan kiri/kanan</small>
              </div>
              <div className="control-tile attitude-tile">
                <div className="attitude-main">
                  <div className="attitude-copy">
                    <span>HEADING</span>
                    <strong>{headingText}</strong>
                  </div>
                  <div className="attitude-visual attitude-visual-compass" aria-hidden="true">
                    <svg width="38" height="38" viewBox="0 0 38 38" className="attitude-svg attitude-svg-compass">
                      <circle cx="19" cy="19" r="15.5" fill="none" stroke="var(--attitude-axis, #cfd9d2)" strokeWidth="1.2" />
                      <circle cx="19" cy="19" r="12.2" fill="none" stroke="var(--attitude-axis-soft, #edf2ee)" strokeWidth="1" />
                      <text x="19" y="7.8" textAnchor="middle" fontSize="5.8" fill="var(--attitude-label, #475569)" fontWeight="800">U</text>
                      <g style={{ transform: `rotate(${yawDeg ?? 0}deg)`, transformOrigin: "19px 19px", transition: "transform 180ms ease-out", opacity: yawDeg == null ? 0.28 : 1 }}>
                        <line x1="19" y1="19" x2="19" y2="9" stroke="#C25934" strokeWidth="1.2" strokeLinecap="round" />
                        <path d="M19 7.5 L22.3 19 L19 17 L15.7 19 Z" fill="#C25934" />
                        <path d="M19 30.5 L22.3 19 L19 21 L15.7 19 Z" fill="#d7ddd8" />
                        <circle cx="19" cy="19" r="2" fill="#C25934" />
                        <circle cx="19" cy="19" r="0.8" fill="var(--attitude-center, #fff7f4)" />
                      </g>
                    </svg>
                  </div>
                </div>
                <small>Arah kompas</small>
              </div>
            </div>

            <div className="control-layout control-layout-secondary">
              <div className="control-tile">
                <span>KEC. RATA-RATA</span>
                <strong>{avgSpeedText}</strong>
                <small>Rata-rata sesi</small>
              </div>
              <div className="control-tile">
                <span>ARUS RATA-RATA</span>
                <strong>{avgCurrentText}</strong>
                <small>Daya baterai</small>
              </div>
              <div className="control-tile">
                <span>DAYA AKTIF</span>
                <strong>{activePowerW}</strong>
                <small>Tegangan × arus</small>
              </div>
            </div>

            <div className="motor-strip">
              <span className="motor-strip-label">
                <Icon name="motor" size={13} /> Motor output
              </span>
              {motors && motors.length > 0 ? (
                <div className="motor-bars">
                  {motors.map((motor) => (
                    <div key={motor.id} className="motor-item motor-bar">
                      <span className="motor-item-label">M{motor.id}</span>{" "}
                      <i className="motor-item-bar"><b style={{ width: `${clampPercent(motor.percent)}%` }} /></i>
                      <strong className="motor-item-val">{numberText(motor.percent, 0)}%</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="motor-empty">Belum ada data motor</span>
              )}
            </div>

            <div className="action-dock">
              <button
                type="button"
                className={`drop-action hold-action ${dropHold > 0 ? "holding" : ""}`}
                disabled={!canDrop}
                aria-label="Tahan 1,5 detik untuk drop benih"
                title={dropDisabledReason || "Tahan 1,5 detik untuk drop"}
                onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture?.(e.pointerId); startDropHold(); }}
                onPointerUp={cancelDropHold}
                onPointerLeave={cancelDropHold}
                onPointerCancel={cancelDropHold}
                onBlur={cancelDropHold}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) startDropHold(); }
                  if (e.key === "Escape") cancelDropHold();
                }}
                onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); cancelDropHold(); } }}
              >
                <span className="hold-progress" style={{ transform: `scaleX(${dropHold})` }} aria-hidden />
                <span className="hold-content">
                  <Icon name="drop" size={16} />
                  <span>{busy === "drop" ? "MENGIRIM..." : "DROP (1.5s)"}</span>
                </span>
              </button>
              <button className="stop-action" onClick={() => setModal("stop")} disabled={busy !== null || !client || !backendOnline} title="Hentikan thruster">
                <Icon name="stop" size={15} />
                <span>STOP THRUSTER</span>
              </button>
              <button type="button" onClick={scrollToMap}>
                <Icon name="location" size={15} />
                <span>PETA</span>
              </button>
              <button type="button" onClick={camOn ? closeCamera : openCamera}>
                <Icon name="camera" size={15} />
                <span>KAMERA</span>
              </button>
            </div>
          </article>
        </div>

        <div className="overview-col overview-col-right">
          <article className="cockpit-panel overview-card power-module-card">
            <div className="panel-head panel-head-3">
              <span className="panel-head-spacer" aria-hidden="true" />
              <h2>Modul Daya PowerCell</h2>
              <div className="panel-head-side panel-head-side-right">
                <Link className="module-detail-link" to="/battery">↗ Detail</Link>
              </div>
            </div>
            <div className="power-compact">
              <div className="power-compact-top">
                <span className="power-compact-pct">{batteryPercent == null ? "--%" : `${numberText(batteryPercent, 0)}%`}</span>
                <span className="power-compact-label">Kapasitas</span>
              </div>
              <div className="power-compact-bar" aria-hidden="true"><i style={{ width: `${clampPercent(batteryPercent)}%` }} /></div>
              <dl className="power-compact-dl">
                <div><dt>Tegangan</dt><dd>{status?.voltage == null ? "-- V" : `${numberText(status.voltage, 1)} V`}</dd></div>
                <div><dt>Kapasitas</dt><dd>{battery?.capacity_mah == null ? "-- mAh" : `${intText(battery.capacity_mah)} mAh`}</dd></div>
                <div><dt>Arus</dt><dd>{status?.current == null ? "-- A" : `${numberText(status.current, 1)} A`}</dd></div>
                <div><dt>Daya Terpakai</dt><dd>{battery?.used_mah == null ? "-- mAh" : `${intText(Math.round(battery.used_mah))} mAh`}</dd></div>
                <div><dt>Sisa Terbang</dt><dd>{battery?.estimated_minutes_left == null ? "--" : `${numberText(battery.estimated_minutes_left, 0)} mnt`}</dd></div>
              </dl>
            </div>
          </article>

          <article className="cockpit-panel overview-card map-panel" id="overview-map">
            <div className="panel-head panel-head-3">
              <div className="panel-head-side panel-head-side-left">
                <Status tone={center ? "online" : "warning"}>{center ? "PELACAKAN" : "TANPA GPS"}</Status>
              </div>
              <h2>Posisi Drone</h2>
              <div className="panel-head-side panel-head-side-right">
                <Link className="module-detail-link" to="/map">↗ Detail</Link>
              </div>
            </div>
            <div className="map-frame">
              <span className="map-coord-pill map-coord-float" title={`${mapCenter.lat.toFixed(6)}, ${mapCenter.lon.toFixed(6)}`}>
                {center ? "DRONE" : "SITE"} {mapCenter.lat.toFixed(5)}, {mapCenter.lon.toFixed(5)}
              </span>
              <DroneMap center={mapCenter} zoom={17} className="overview-map">
                {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
                <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" color="#237049" />
              </DroneMap>
            </div>
          </article>

          <article className="cockpit-panel overview-card weather-panel">
            <div className="panel-head panel-head-3 panel-head-weather">
              <span className="panel-head-spacer" aria-hidden="true" />
              <h2>Cuaca Lokasi</h2>
              <div className="panel-head-side panel-head-side-right weather-head-actions">
                <button type="button" className="weather-retry" onClick={weather.reload}>Muat ulang</button>
                <Link className="module-detail-link" to="/weather">↗ Detail</Link>
              </div>
            </div>
            <div className="weather-subhead">
              <Status tone={weather.status === "loading" ? "unknown" : weatherTone}>
                {weather.status === "loading" ? "MEMUAT" : weatherRiskText}
              </Status>
            </div>
            {!currentWeather ? (
              <div className="weather-empty">
                <p>{weather.status === "error" ? `Gagal memuat BMKG: ${weather.error ?? "permintaan gagal"}` : "Menunggu prakiraan BMKG."}</p>
                <div className="weather-empty-foot">
                  <span>{weatherLabel}</span>
                  <button type="button" className="weather-retry" onClick={weather.reload}>Muat ulang</button>
                </div>
              </div>
            ) : (
              <div className="weather-body">
                <div className="weather-now">
                  {currentWeather.image ? (
                    <img src={currentWeather.image} alt={currentWeather.weather_desc ?? "Cuaca"} width={42} height={42} loading="lazy" decoding="async" />
                  ) : null}
                  <div>
                    <b>{currentWeather.t == null ? "--\u00b0C" : `${currentWeather.t}\u00b0C`}</b>
                    <span>{currentWeather.weather_desc ?? "--"}</span>
                    <small>{fmtSlotClock(currentWeather)} WIB / {fmtSlotDay(currentWeather)}</small>
                  </div>
                </div>
                <dl className="weather-metrics">
                  <div className="weather-metric-wide">
                    <dt>Angin</dt>
                    <dd className="wind-value">
                      {windArrowDeg != null ? (
                        <svg className="wind-arrow-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${windArrowDeg}deg)` }} aria-hidden="true">
                          <path d="M12 19V5" />
                          <path d="m5 12 7-7 7 7" />
                        </svg>
                      ) : null}
                      <span>{windSpeedText}{windDir !== "--" ? ` (${windDir})` : ""}</span>
                    </dd>
                  </div>
                  <div><dt>Kelembapan</dt><dd>{currentWeather.hu == null ? "--" : `${currentWeather.hu}%`}</dd></div>
                  <div><dt>Curah hujan</dt><dd>{currentWeather.tp == null ? "--" : `${currentWeather.tp} mm`}</dd></div>
                </dl>
                <p className="weather-place">{weatherLabel}{place?.kotkab ? ` / ${place.kotkab}` : ""}</p>
              </div>
            )}
          </article>
        </div>
      </section>

        {error ? (
          <div className="overview-banner" role="alert">
            {error}
          </div>
        ) : null}

        {modal ? (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="overview-modal-title"
            onClick={() => (busy ? undefined : setModal(null))}
          >
            <div className="confirm-modal" onClick={(event) => event.stopPropagation()}>
              <button className="modal-close" onClick={() => setModal(null)} aria-label="Tutup">
                <Icon name="close" />
              </button>
              <span className="modal-icon danger">
                <Icon name="stop" size={21} />
              </span>
              <small>KONFIRMASI KONTROL</small>
              <h2 id="overview-modal-title">Kirim stop thruster?</h2>
              <p>
                Perintah ini mengirim POST /thruster/stop untuk menghentikan thruster/dropper. Tidak mengubah status arm drone.
              </p>
              <div className="modal-notice">
                <Icon name="alert" size={15} />
                {backendOnline ? "Perintah akan dikirim ke backend aktif." : "Backend offline. Perintah mungkin gagal."}
              </div>
              <div className="modal-actions">
                <button onClick={() => setModal(null)} disabled={busy !== null}>
                  Batalkan
                </button>
                <button
                  className="danger-confirm"
                  onClick={() => void runAction("stop")}
                  disabled={busy !== null}
                >
                  {busy ? "Mengirim..." : "Konfirmasi"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {camOn && !modal ? (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="camera-modal-title"
            onClick={closeCamera}
          >
            <div className="confirm-modal camera-modal" onClick={(event) => event.stopPropagation()}>
              <button className="modal-close" onClick={closeCamera} aria-label="Tutup kamera">
                <Icon name="close" />
              </button>
              <small>LIVE CAMERA</small>
              <h2 id="camera-modal-title">Stream kamera drone</h2>
              <p>Preview ESP32-CAM dimuat sesuai permintaan dan tidak ditampilkan permanen di halaman utama.</p>
              <div className={`camera-stage ${camState}`}>
                <img
                  key={camKey}
                  src={videoSrc}
                  alt="Live stream kamera drone"
                  width={640}
                  height={360}
                  loading="eager"
                  decoding="async"
                  onLoad={() => setCamState("live")}
                  onError={() => setCamState("error")}
                />
                {camState === "connecting" ? <div className="camera-overlay">CONNECTING</div> : null}
                {camState === "error" ? <div className="camera-overlay error">STREAM ERROR</div> : null}
              </div>
              <div className="camera-modal-foot">
                <Status tone={camState === "live" ? "online" : camState === "error" ? "danger" : "warning"}>
                  {camStatusLabel}
                </Status>
                <span className="camera-source">ESP32-CAM melalui backend</span>
              </div>
              <div className="modal-actions">
                <button onClick={openCamera}>Muat ulang</button>
                <button onClick={closeCamera}>Tutup</button>
              </div>
            </div>
          </div>
        ) : null}

        {toast ? (
          <div className="overview-toast" role="status">
            <Icon name="alert" size={15} />
            {toast}
          </div>
        ) : null}
    </CommandShell>
  );
}
