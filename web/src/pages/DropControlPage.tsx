import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { CommandShell } from "../components/layout/CommandShell";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { DropMarkers } from "../components/map/DropMarkers";
import { FlightPath } from "../components/map/FlightPath";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDroneStore } from "../store/droneStore";
import { exportDropsExcel, exportDropsPdf } from "../utils/reports";
import { dropBucketsByDay, dropBucketsByHour, summarizeDrops } from "../utils/dropStats";
import type { DropConfig, DropRecord, SeedConfig, ThrusterStopResponse } from "../types";
import { useMap } from "react-leaflet";
import { RotaryChamber3D } from "../components/drop/RotaryChamber3D";
import "../styles/drop-page.css";

type ConfigState = "local" | "synced" | "saving" | "error";
type TrackPoint = { lat: number; lon: number; time: number };

const CFG_KEY = "astra.drop.config.v1";
const WEIGHT_KEY = "astra.seed.weight.v1";
const TRACK_KEY = "astra.drop.track.v1";
const DEFAULT_CFG = { thrust_percent: 70, duration_s: 1.5 };
const DEFAULT_WEIGHT = 2.5;
const MAX_TRACK = 2000;

function clamp(n: number, min: number, max: number): number { return Math.min(max, Math.max(min, n)); }

function loadCfg() {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) return DEFAULT_CFG;
    const p = JSON.parse(raw) as Partial<typeof DEFAULT_CFG>;
    const thrust = Number(p.thrust_percent);
    const duration = Number(p.duration_s);
    return {
      thrust_percent: Number.isFinite(thrust) ? clamp(thrust, 0, 100) : DEFAULT_CFG.thrust_percent,
      duration_s: Number.isFinite(duration) ? clamp(duration, 0.1, 10) : DEFAULT_CFG.duration_s,
    };
  } catch { return DEFAULT_CFG; }
}
function saveCfg(v: typeof DEFAULT_CFG) { try { localStorage.setItem(CFG_KEY, JSON.stringify(v)); } catch { /* ignore */ } }
function loadWeight(): number {
  try {
    const raw = localStorage.getItem(WEIGHT_KEY);
    const n = raw == null ? NaN : Number(raw);
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_WEIGHT;
  } catch { return DEFAULT_WEIGHT; }
}
function saveWeight(v: number) { try { localStorage.setItem(WEIGHT_KEY, String(v)); } catch { /* ignore */ } }
function loadTrack(): TrackPoint[] {
  try {
    const raw = localStorage.getItem(TRACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p) => {
        const r = p as Partial<TrackPoint>;
        const lat = Number(r.lat); const lon = Number(r.lon); const time = Number(r.time);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return { lat, lon, time: Number.isFinite(time) ? time : Date.now() } as TrackPoint;
      })
      .filter((p): p is TrackPoint => p !== null)
      .slice(-MAX_TRACK);
  } catch { return []; }
}
function saveTrack(points: TrackPoint[]) {
  try { localStorage.setItem(TRACK_KEY, JSON.stringify(points.slice(-MAX_TRACK))); } catch { /* ignore */ }
}

function pad(n: number): string { return String(n).padStart(2, "0"); }
function fmtClock(v: number): string {
  return new Date(v).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/:/g, ".");
}
function fmtDateTimeFull(v: number): string {
  const d = new Date(v);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function fmtCoord5(lat: number | null | undefined, lon: number | null | undefined): string {
  if (lat == null || lon == null) return "--";
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}
function num(v: number | null | undefined, digits = 0): string {
  if (v == null || !Number.isFinite(v)) return "--";
  return v.toFixed(digits);
}
function samePoint(a: TrackPoint | undefined, lat: number, lon: number): boolean {
  if (!a) return false;
  return Math.abs(a.lat - lat) < 0.00001 && Math.abs(a.lon - lon) < 0.00001;
}

function ComboChart({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) {
    return (
      <div className="drop-chart-empty" aria-label="Belum ada data sebaran drop">
        <svg className="drop-chart-empty-grid" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          {[12, 24, 36, 48].map((y) => (
            <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#E2E8F0" strokeWidth="0.8" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <span className="drop-chart-empty-text">Belum ada data sebaran drop.</span>
      </div>
    );
  }
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 760;
  const h = 220;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const barW = innerW / data.length;
  const linePoints = data.map((d, i) => {
    const x = padL + i * barW + barW / 2;
    const y = padT + innerH - (d.value / max) * innerH;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg className="drop-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-label="Grafik sebaran drop">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = padT + innerH * (1 - t);
        return <line key={t} x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e7ece7" strokeWidth="1" />;
      })}
      {data.map((d, i) => {
        const bh = (d.value / max) * innerH;
        const x = padL + i * barW + barW * 0.2;
        const y = padT + innerH - bh;
        return <rect key={`${d.label}-${i}`} x={x} y={y} width={Math.max(2, barW * 0.6)} height={bh} rx="4" fill="#dbe6d9" />;
      })}
      <polyline points={linePoints} fill="none" stroke="#6f8f72" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => {
        const x = padL + i * barW + barW / 2;
        const y = padT + innerH - (d.value / max) * innerH;
        return <circle key={`p-${d.label}-${i}`} cx={x} cy={y} r="2.8" fill="#6f8f72" />;
      })}
      {data.map((d, i) => {
        const x = padL + i * barW + barW / 2;
        return <text key={`l-${d.label}-${i}`} x={x} y={h - 7} textAnchor="middle" fontSize="9" fill="#64748b">{d.label}</text>;
      })}
    </svg>
  );
}

function MapInvalidateOnShow({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!active) return;
    const run = () => { map.invalidateSize(); };
    const raf = window.requestAnimationFrame(run);
    const t = window.setTimeout(run, 120);
    return () => { window.cancelAnimationFrame(raf); window.clearTimeout(t); };
  }, [active, map]);
  return null;
}

export function DropControlPage() {
  const status = useDroneStore((s) => s.status);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const drops = useDropHistory(lastDrop);

  const [cfg, setCfg] = useState(loadCfg);
  const [cfgState, setCfgState] = useState<ConfigState>("local");
  const [cfgMsg, setCfgMsg] = useState<string | null>(null);
  const [weight, setWeight] = useState<number>(loadWeight);
  const [seedInput, setSeedInput] = useState("100");
  const [busy, setBusy] = useState<"drop" | "stop" | "seed" | "config" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [spreadMode, setSpreadMode] = useState<"hour" | "day">("hour");
  const [detailTab, setDetailTab] = useState<"chart" | "table">("chart");
  const [dropHold, setDropHold] = useState(0);
  const [track, setTrack] = useState<TrackPoint[]>(loadTrack);
  const [chamberMode, setChamberMode] = useState<"transparent" | "closed">("transparent");

  const dropHoldRef = useRef<number | null>(null);
  const dropHoldStartRef = useRef(0);
  const dropTriggeredRef = useRef(false);
  const busyRef = useRef<typeof busy>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const mapWrapRef = useRef<HTMLDivElement>(null);

  const seed = status?.seed;
  const seedDropped = seed?.dropped ?? null;
  const seedRemaining = seed?.remaining ?? null;
  const estWeightG = seedRemaining != null && Number.isFinite(weight) && weight > 0 ? seedRemaining * weight : null;

  const canDrop = !busy && !!client && backendOnline && !!status?.armed && (seedRemaining ?? 0) > 0;
  const dropDisabledReason = !client || !backendOnline
    ? "Backend/MQTT offline"
    : !status?.armed
      ? "Drone belum Armed (disarm/lock aktif)"
      : (seedRemaining ?? 0) <= 0
        ? "Benih habis (sisa 0)"
        : busy === "drop"
          ? "Drop sedang diproses"
          : busy
            ? "Aksi lain sedang berjalan"
            : null;

  const summary = useMemo(() => summarizeDrops(drops), [drops]);
  const buckets = useMemo(() => (spreadMode === "hour" ? dropBucketsByHour(drops) : dropBucketsByDay(drops)), [drops, spreadMode]);
  const trackDistanceM = useMemo(() => {
    if (track.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < track.length; i++) {
      const a = track[i - 1], b = track[i];
      const R = 6371000;
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLon = ((b.lon - a.lon) * Math.PI) / 180;
      const lat1 = (a.lat * Math.PI) / 180;
      const lat2 = (b.lat * Math.PI) / 180;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      total += 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
    }
    return total;
  }, [track]);
  const tableDrops = useMemo(() => [...drops].reverse(), [drops]);
  const latestDrop = useMemo(() => (drops.length > 0 ? drops[drops.length - 1] : lastDrop), [drops, lastDrop]);
  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const hasDronePos = droneLat != null && droneLon != null && !(droneLat === 0 && droneLon === 0);
  const mapCenter = hasDronePos
    ? { lat: droneLat as number, lon: droneLon as number }
    : track.length > 0
      ? { lat: track[track.length - 1].lat, lon: track[track.length - 1].lon }
      : { lat: -6.89004, lon: 107.61026 };

  useEffect(() => { busyRef.current = busy; }, [busy]);
  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (e: MouseEvent) => { if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setExportOpen(false); };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("mousedown", onDown); window.removeEventListener("keydown", onKey); };
  }, [exportOpen]);

  useEffect(() => {
    if (!hasDronePos) return;
    const lat = droneLat as number;
    const lon = droneLon as number;
    setTrack((prev) => {
      const last = prev[prev.length - 1];
      if (samePoint(last, lat, lon)) return prev;
      const next = [...prev, { lat, lon, time: Date.now() }].slice(-MAX_TRACK);
      saveTrack(next);
      return next;
    });
  }, [droneLat, droneLon, hasDronePos]);

  useEffect(() => {
    const el = mapWrapRef.current;
    if (!el) return;
    const invalidate = () => { window.dispatchEvent(new Event("resize")); };
    const raf = window.requestAnimationFrame(invalidate);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => invalidate()) : null;
    ro?.observe(el);
    return () => { window.cancelAnimationFrame(raf); ro?.disconnect(); };
  }, []);

  const cancelDropHold = () => {
    if (dropHoldRef.current !== null) { window.clearInterval(dropHoldRef.current); dropHoldRef.current = null; }
    dropTriggeredRef.current = false;
    setDropHold(0);
  };
  useEffect(() => () => { if (dropHoldRef.current !== null) window.clearInterval(dropHoldRef.current); }, []);
  useEffect(() => { if (!canDrop) cancelDropHold(); }, [canDrop]);

  async function run(kind: "drop" | "stop") {
    if (busyRef.current) return;
    if (kind === "drop" && (!client || !backendOnline || !status?.armed || (seedRemaining ?? 0) <= 0)) return;
    if (kind === "stop" && (!client || !backendOnline)) return;
    busyRef.current = kind;
    setBusy(kind);
    setNotice(null);
    try {
      if (kind === "drop") {
        await send<DropRecord>("drop");
        setNotice("Perintah drop terkirim.");
      } else {
        const r = await send<ThrusterStopResponse>("thruster-stop");
        setNotice(r.stopped ? "Perintah stop thruster terkirim." : "Thruster sudah berhenti.");
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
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
        void run("drop");
      }
    }, 30);
  }

  async function submitSeed(e: FormEvent) {
    e.preventDefault();
    const loaded = Math.floor(Number(seedInput));
    if (!Number.isFinite(loaded) || loaded < 1) { setNotice("Jumlah benih minimal 1 butir."); return; }
    if (busyRef.current || !client || !backendOnline) return;
    busyRef.current = "seed";
    setBusy("seed");
    setNotice(null);
    try {
      await send<SeedConfig>("seed-load", { loaded });
      setNotice("Benih berhasil dimuat ulang. Hitungan terjatuh direset.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  async function submitConfig(e: FormEvent) {
    e.preventDefault();
    const thrust = clamp(Number(cfg.thrust_percent), 0, 100);
    const duration = clamp(Number(cfg.duration_s), 0.1, 10);
    const next = { thrust_percent: thrust, duration_s: duration };
    setCfg(next);
    saveCfg(next);
    if (busyRef.current || !client || !backendOnline) { setCfgState("local"); setCfgMsg("Disimpan lokal. Kirim saat backend online."); return; }
    busyRef.current = "config";
    setBusy("config");
    setCfgState("saving");
    setCfgMsg(null);
    try {
      await send<DropConfig>("drop-config", { thrust_percent: thrust, duration_s: duration });
      setCfgState("synced");
      setCfgMsg("Konfigurasi tersinkron ke backend.");
    } catch (err) {
      setCfgState("error");
      setCfgMsg(err instanceof Error ? err.message : "Gagal sinkron.");
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  function resetTrack() {
    setTrack([]);
    try { localStorage.removeItem(TRACK_KEY); } catch { /* ignore */ }
    setNotice("Jejak terbang direset.");
  }

  function runExport(kind: "pdf" | "excel") {
    setExportOpen(false);
    if (kind === "pdf") exportDropsPdf(drops);
    else exportDropsExcel(drops);
  }

  const configBadge = cfgState === "synced"
    ? { cls: "is-ok", text: "Tersinkron" }
    : cfgState === "saving"
      ? { cls: "is-warn", text: "Mengirim..." }
      : cfgState === "error"
        ? { cls: "is-bad", text: "Gagal sinkron" }
        : { cls: "is-warn", text: "Lokal" };

  const interlockText = !client || !backendOnline
    ? "Backend/MQTT offline. Eksekusi dikunci."
    : !status?.armed
      ? "Drone belum Armed. Interlock eksekusi aktif."
      : (seedRemaining ?? 0) <= 0
        ? "Muatan kosong. Isi benih sebelum drop."
        : busy === "drop"
          ? "Perintah drop sedang diproses..."
          : "Armed. Siap mengeksekusi drop.";

  const interlockCls = !client || !backendOnline || (seedRemaining ?? 0) <= 0
    ? "is-bad"
    : !status?.armed || busy
      ? "is-warn"
      : "is-ok";

  const latestCoord = fmtCoord5(latestDrop?.lat, latestDrop?.lon);
  const latestTime = latestDrop?.time ? fmtDateTimeFull(latestDrop.time) : "--";

  return (
    <CommandShell
      contextTitle="Penaburan Benih"
      contextSub={<>Kontrol Hopper &amp; Dropper &middot; Mekanisme Rotary Chamber &amp; Misi</>}
      mainClassName="command-main--drop"
    >
      <div className="drop-ops">
        {notice ? <div className="drop-notice" role="status">{notice}</div> : null}

        <div className="drop-column drop-column-left">
          <p className="drop-section-label">3D MEKANIK ROTARY CHAMBER &amp; KONTROL DROPPER</p>

          <article className="drop-card drop-mech-card">
            <div className="drop-card-head drop-card-head-3">
              <div className="drop-head-side drop-head-side-left">
                <span className={`drop-badge ${seedRemaining != null && seedRemaining > 0 ? "is-ok" : "is-bad"}`}>{seedRemaining != null && seedRemaining > 0 ? "TERISI" : "KOSONG"}</span>
              </div>
              <h2>Mekanisme Rotary Chamber</h2>
              <span className="drop-head-spacer" aria-hidden="true" />
            </div>
            <div className="drop-mech-body">
              <div className="drop-mech-visual">
                <RotaryChamber3D thrustPercent={cfg.thrust_percent} active={busy === "drop" || dropHold > 0} onModeChange={setChamberMode} />
                <div className="drop-mech-caption">
                  <strong>Rotary Chamber Dropper (Thrust: {Math.round(cfg.thrust_percent)}%)</strong>
                  <span>{chamberMode === "transparent" ? "Mekanisme Rotor Transparan" : "Casing Pelindung Tertutup"}</span>
                  <span className="drop-mech-weight">
                    Est. Bobot: {estWeightG == null ? "--" : `${estWeightG.toFixed(0)} g`} {"·"}
                    <label className="drop-inline-weight">
                      <input
                        className="drop-inline-weight-input"
                        type="number"
                        min={0.1}
                        step={0.1}
                        value={weight}
                        onChange={(e) => { const v = Number(e.target.value); setWeight(v); if (Number.isFinite(v) && v > 0) saveWeight(v); }}
                        aria-label="Gram per butir"
                      />
                      <span>g/btr</span>
                    </label>
                  </span>
                </div>
              </div>

              <form className="drop-fill-form" onSubmit={submitSeed}>
                <div className="drop-form-title">Form Isi Ulang</div>
                <label className="drop-field">
                  <span>Jumlah butir</span>
                  <input className="drop-input" type="number" min={1} step={1} inputMode="numeric" value={seedInput} onChange={(e) => setSeedInput(e.target.value)} />
                </label>
                <div className="drop-presets" aria-label="Preset isi ulang">
                  {[50, 100, 250].map((n) => (
                    <button key={n} type="button" className="drop-preset" onClick={() => setSeedInput(String(n))}>+{n}</button>
                  ))}
                </div>
                <button type="submit" className="drop-btn-primary" disabled={busy !== null || !client || !backendOnline}>
                  {busy === "seed" ? "Memuat..." : "Muat Benih"}
                </button>
                <p className="drop-form-note">Muat ulang akan mereset hitungan benih terjatuh di backend.</p>
              </form>
            </div>
          </article>

                    <article className="drop-card drop-settings-card">
            <div className="drop-card-head drop-card-head-3">
              <span className="drop-head-spacer" aria-hidden="true" />
              <h2>Setelan Dropper</h2>
              <div className="drop-head-side drop-head-side-right">
                <span className={`drop-badge ${configBadge.cls}`}>{configBadge.text}</span>
              </div>
            </div>
            <form className="drop-config-form" onSubmit={submitConfig}>
              <label className="drop-field">
                <div className="drop-field-row"><span>Thrust Dropper</span><strong>{Math.round(cfg.thrust_percent)}%</strong></div>
                <input className="drop-range" type="range" min={0} max={100} step={1} value={cfg.thrust_percent}
                  onChange={(e) => { setCfgState("local"); setCfg((p) => ({ ...p, thrust_percent: Number(e.target.value) })); }} />
              </label>
              <div className="drop-config-row drop-config-row-compact">
                <label className="drop-field drop-field-grow">
                  <span>Durasi Buka</span>
                  <div className="drop-stepper">
                    <button type="button" className="drop-stepper-btn" onClick={() => { setCfgState("local"); setCfg((p) => ({ ...p, duration_s: clamp(Number((p.duration_s - 0.1).toFixed(2)), 0.1, 10) })); }} aria-label="Kurangi durasi"><Minus size={14} strokeWidth={2.2} /></button>
                    <input className="drop-input drop-input-step" type="number" min={0.1} max={10} step={0.1} value={cfg.duration_s}
                      onChange={(e) => { setCfgState("local"); setCfg((p) => ({ ...p, duration_s: Number(e.target.value) })); }} />
                    <button type="button" className="drop-stepper-btn" onClick={() => { setCfgState("local"); setCfg((p) => ({ ...p, duration_s: clamp(Number((p.duration_s + 0.1).toFixed(2)), 0.1, 10) })); }} aria-label="Tambah durasi"><Plus size={14} strokeWidth={2.2} /></button>
                    <span className="drop-stepper-unit">detik</span>
                  </div>
                </label>
                <button type="submit" className="drop-btn-secondary drop-save-inline" disabled={busy !== null}>
                  {busy === "config" ? "Menyimpan..." : "Simpan Setelan"}
                </button>
              </div>
              <span className="drop-config-msg">{cfgMsg ?? " "}</span>
            </form>
          </article>

                    <article className="drop-card drop-control-card">
            <div className="drop-card-head drop-card-head-3">
              <span className="drop-head-spacer" aria-hidden="true" />
              <h2>Kontrol Drop</h2>
              <div className="drop-head-side drop-head-side-right">
                <span className={`drop-badge ${status?.armed ? "is-ok" : "is-bad"}`}>{status?.armed ? "ARMED" : "DISARMED"}</span>
              </div>
            </div>

            <div className={`drop-interlock ${interlockCls}`} role="status" aria-live="polite">
              <span className="drop-interlock-dot" aria-hidden="true" />
              <span>{interlockText}</span>
            </div>

            <div className="drop-control-main">
              <button
                type="button"
                className={`drop-action-btn drop-hold-btn ${dropHold > 0 ? "is-holding" : ""} ${!canDrop ? "is-locked" : ""}`}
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
                <span className="drop-hold-progress" style={{ transform: `scaleX(${dropHold})` }} aria-hidden />
                <span className="drop-hold-content">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/></svg>
                  <span>{busy === "drop" ? "MENGIRIM..." : "TAHAN 1.5s UNTUK DROP"}</span>
                </span>
              </button>

              <button type="button" className="drop-action-btn drop-stop-btn" onClick={() => void run("stop")} disabled={busy !== null || !client || !backendOnline} title="Hentikan thruster">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/><circle cx="12" cy="12" r="8"/></svg>
                <span>{busy === "stop" ? "MENGHENTIKAN..." : "STOP THRUSTER"}</span>
              </button>
            </div>

            <div className="drop-control-footer">
              <div><span>Mode</span><strong>{status?.mode ?? "--"}</strong></div>
              <div><span>Sisa benih</span><strong>{seedRemaining == null ? "--" : `${seedRemaining} butir`}</strong></div>
            </div>
          </article>
        </div>

        <div className="drop-column drop-column-right">
          <p className="drop-section-label">MISI PENABURAN &amp; ANALITIK</p>

                    <article className="drop-card drop-map-card">
            <div className="drop-card-head drop-card-head-3">
              <div className="drop-head-side drop-head-side-left">
                <span className="drop-badge is-ok">LIVE TRACKING</span>
              </div>
              <h2>Peta Misi Operasi</h2>
              <div className="drop-head-side drop-head-side-right">
                <button type="button" className="drop-btn-ghost" onClick={resetTrack}>Reset Jejak</button>
              </div>
            </div>
            <div className="drop-map-wrap" ref={mapWrapRef}>
              <DroneMap center={mapCenter} zoom={17} className="drop-mini-map">
                <MapInvalidateOnShow active={true} />
                {track.length > 1 ? <FlightPath points={track.map((p) => ({ lat: p.lat, lon: p.lon }))} /> : null}
                {drops.length > 0 ? <DropMarkers drops={drops} /> : null}
                {hasDronePos ? <DroneMarker lat={droneLat as number} lon={droneLon as number} heading={status?.yaw ?? null} /> : null}
              </DroneMap>
            </div>
            <div className="drop-map-summary">
              <div><span>Titik Jejak GPS</span><strong>{track.length}</strong></div>
              <div><span>Jarak Rute</span><strong>{trackDistanceM < 1 ? "--" : trackDistanceM < 1000 ? `${trackDistanceM.toFixed(0)} m` : `${(trackDistanceM / 1000).toFixed(2)} km`}</strong></div>
              <div><span>Titik Drop</span><strong>{drops.length}</strong></div>
            </div>
            <div className="drop-map-footer">
              <span>Koordinat terakhir: {latestCoord}</span>
              <span>Waktu: {latestTime}</span>
            </div>
          </article>

          <article className="drop-card drop-analytics-card">
            <div className="drop-card-head drop-card-head-3">
              <div className="drop-head-side drop-head-side-left">
                <span className="drop-badge is-neutral">Total: {seedDropped ?? drops.length} butir</span>
              </div>
              <h2>Analitik &amp; Riwayat Drop</h2>
              <div className="drop-head-side drop-head-side-right">
                <div className="drop-export" ref={exportRef}>
                  <button type="button" className="drop-btn-ghost" onClick={() => setExportOpen((v) => !v)} aria-haspopup="menu" aria-expanded={exportOpen} disabled={drops.length === 0}>
                    Ekspor {"\u25BE"}
                  </button>
                  {exportOpen ? (
                    <div className="drop-export-menu" role="menu" aria-label="Ekspor data drop">
                      <button type="button" role="menuitem" onClick={() => runExport("pdf")} disabled={drops.length === 0}>Ekspor PDF</button>
                      <button type="button" role="menuitem" onClick={() => runExport("excel")} disabled={drops.length === 0}>Ekspor Excel</button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="drop-analytics-tabs">
              <div className="drop-segmented" role="group" aria-label="Tampilan analitik">
                <button type="button" className={detailTab === "chart" ? "is-active" : ""} onClick={() => setDetailTab("chart")}>Grafik Sebaran</button>
                <button type="button" className={detailTab === "table" ? "is-active" : ""} onClick={() => setDetailTab("table")}>Tabel Riwayat</button>
              </div>
              {detailTab === "chart" ? (
                <div className="drop-segmented" role="group" aria-label="Mode grafik">
                  <button type="button" className={spreadMode === "hour" ? "is-active" : ""} onClick={() => setSpreadMode("hour")}>Jam</button>
                  <button type="button" className={spreadMode === "day" ? "is-active" : ""} onClick={() => setSpreadMode("day")}>Hari</button>
                </div>
              ) : <span />}
            </div>

            {detailTab === "chart" ? (
              <div className="drop-chart-wrap">
                <ComboChart data={buckets} />
              </div>
            ) : (
              <div className="drop-table-wrap">
                {tableDrops.length === 0 ? (
                  <div className="drop-chart-empty">Belum ada data drop.</div>
                ) : (
                  <table className="drop-table">
                    <thead>
                      <tr>
                        <th>WAKTU</th>
                        <th>KOORDINAT</th>
                        <th>THRUST</th>
                        <th>DURASI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tableDrops.slice(0, 30).map((d, i) => (
                        <tr key={`${d.time}-${i}`}>
                          <td title={fmtDateTimeFull(d.time)}>{fmtClock(d.time)}</td>
                          <td>{fmtCoord5(d.lat, d.lon)}</td>
                          <td>{d.thrust == null ? "--" : `${Math.round(d.thrust)}%`}</td>
                          <td>{d.duration == null ? "--" : `${num(d.duration, 1)}s`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            <div className="drop-chart-foot">
              <div><span>Rata-rata Thrust</span><strong>{summary.avg_thrust == null ? "--" : `${num(summary.avg_thrust, 0)}%`}</strong></div>
              <div><span>Total Durasi</span><strong>{summary.total_duration_s == null ? "--" : `${num(summary.total_duration_s, 1)} s`}</strong></div>
              <div><span>Titik Valid</span><strong>{summary.located}</strong></div>
            </div>
          </article>
        </div>
      </div>
    </CommandShell>
  );
}
