import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  MapPin,
  RefreshCw,
  Sun,
} from "lucide-react";
import { CommandShell } from "../components/layout/CommandShell";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { useWeather } from "../hooks/useWeather";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { fmtCoord, fmtNumber } from "../utils/format";
import { distanceKm, isValidCoord } from "../utils/geo";
import {
  assessSlot,
  compassFromDeg,
  fmtAnalysis,
  fmtSlotClock,
  pickCurrentSlot,
  slotMs,
} from "../utils/weather";
import type { BmkgSlot } from "../api/bmkg";
import "../styles/weather-page.css";

type RiskLevel = "ok" | "warn" | "bad";
type TabKey = "compass" | "trend";

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function levelLabel(level: RiskLevel): string {
  if (level === "bad") return "Tidak Aman";
  if (level === "warn") return "Waspada";
  return "Aman";
}

function levelLabelFlight(level: RiskLevel): string {
  if (level === "bad") return "Tidak Aman";
  if (level === "warn") return "Waspada";
  return "Aman Terbang";
}

function windLevel(ws: number | null | undefined): RiskLevel {
  if (ws == null || !Number.isFinite(ws)) return "ok";
  if (ws >= 25) return "bad";
  if (ws >= 15) return "warn";
  return "ok";
}
function rainLevel(tp: number | null | undefined): RiskLevel {
  if (tp == null || !Number.isFinite(tp)) return "ok";
  if (tp >= 0.5) return "bad";
  if (tp > 0) return "warn";
  return "ok";
}
function thunderLevel(code: number | null | undefined): RiskLevel {
  if (code == null || !Number.isFinite(code)) return "ok";
  return code >= 95 ? "bad" : "ok";
}
function humidityLevel(hu: number | null | undefined): RiskLevel {
  if (hu == null || !Number.isFinite(hu)) return "ok";
  if (hu >= 95) return "bad";
  if (hu >= 90) return "warn";
  return "ok";
}
function overallLevel(slot: BmkgSlot | null | undefined): RiskLevel {
  const levels = [windLevel(slot?.ws), rainLevel(slot?.tp), thunderLevel(slot?.weather), humidityLevel(slot?.hu)];
  if (levels.includes("bad")) return "bad";
  if (levels.includes("warn")) return "warn";
  // fallback to existing util for visibility/other reasons
  const r = assessSlot(slot);
  return r.level;
}

function reasonsFor(slot: BmkgSlot | null | undefined): string[] {
  if (!slot) return [];
  const out: string[] = [];
  if (slot.tp != null && slot.tp > 0) out.push(`Hujan ${fmtNumber(slot.tp, 1)} mm`);
  if (slot.weather != null && slot.weather >= 95) out.push("potensi hujan petir");
  if (slot.ws != null && slot.ws >= 25) out.push(`angin ${fmtNumber(slot.ws, 1)} km/jam`);
  else if (slot.ws != null && slot.ws >= 15) out.push(`angin ${fmtNumber(slot.ws, 1)} km/jam`);
  if (slot.hu != null && slot.hu >= 90) out.push(`kelembapan ${fmtNumber(slot.hu, 0)}%`);
  const base = assessSlot(slot);
  for (const r of base.reasons) {
    if (!out.some((x) => x.toLowerCase().includes(r.toLowerCase().slice(0, 8)))) out.push(r);
  }
  return out;
}

function weatherIcon(slot: BmkgSlot | null | undefined) {
  const code = slot?.weather ?? null;
  const desc = (slot?.weather_desc ?? "").toLowerCase();
  if (code != null && code >= 95) return CloudLightning;
  if (desc.includes("petir")) return CloudLightning;
  if (desc.includes("kabut") || desc.includes("asap")) return CloudFog;
  if (code != null && code >= 60) return CloudRain;
  if (desc.includes("hujan")) return CloudDrizzle;
  if (code != null && code >= 3) return Cloud;
  if (code != null && code >= 1) return CloudSun;
  if (desc.includes("berawan")) return CloudSun;
  if (desc.includes("cerah")) return Sun;
  return CloudSun;
}

function rainIntensity(tp: number | null | undefined): string {
  if (tp == null || !Number.isFinite(tp) || tp <= 0) return "Tidak ada hujan";
  if (tp < 0.5) return "Hujan sangat ringan";
  if (tp < 2) return "Hujan ringan";
  if (tp < 10) return "Hujan sedang";
  return "Hujan lebat";
}
function humidityNote(hu: number | null | undefined): string {
  if (hu == null || !Number.isFinite(hu)) return "Data tidak tersedia";
  if (hu >= 90) return "Udara sangat lembap";
  if (hu >= 75) return "Udara lembap";
  if (hu >= 50) return "Kelembapan sedang";
  return "Udara cenderung kering";
}
function cloudNote(tcc: number | null | undefined): string {
  if (tcc == null || !Number.isFinite(tcc)) return "Data tidak tersedia";
  if (tcc >= 80) return "Langit tertutup awan";
  if (tcc >= 50) return "Berawan";
  if (tcc >= 20) return "Cerah berawan";
  return "Langit cenderung cerah";
}

function windDirLabel(slot: BmkgSlot | null | undefined): string {
  const card = slot?.wd ?? compassFromDeg(slot?.wd_deg ?? null);
  if (card) return card;
  return "--";
}

function fmtDayLong(slot: BmkgSlot | null | undefined): string {
  const local = slot?.local_datetime;
  if (!local || local.length < 10) return "--/--";
  const d = local.slice(8, 10);
  const m = local.slice(5, 7);
  return `${d}/${m}`;
}

function slotClock(slot: BmkgSlot | null | undefined): string {
  return fmtSlotClock(slot);
}

function findSafeWindow(slots: BmkgSlot[], startIdx: number): string {
  // find next contiguous safe window (overallLevel ok) scanning forward from startIdx
  const n = slots.length;
  if (n === 0) return "Belum ada data prakiraan.";
  let i = Math.max(0, startIdx);
  // move to first ok
  while (i < n && overallLevel(slots[i]) !== "ok") i++;
  if (i >= n) return "Seluruh 20 slot prakiraan masih berisiko. Tunda penerbangan sampai kondisi aman.";
  const start = slots[i];
  let j = i;
  while (j + 1 < n && overallLevel(slots[j + 1]) === "ok") j++;
  const end = slots[j];
  // estimate end time as end slot + 3h
  const endMs = slotMs(end);
  const endClock = Number.isFinite(endMs)
    ? new Date(endMs + 3 * 60 * 60 * 1000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).replace(":", ".")
    : fmtSlotClock(end);
  const startDay = fmtDayLong(start);
  const endDay = fmtDayLong(end);
  const dayLabel = startDay === endDay ? startDay : `${startDay}-${endDay}`;
  const cond = end.weather_desc ?? start.weather_desc ?? "Kondisi aman";
  const tp = end.tp ?? start.tp;
  return `Jendela Aman: ${fmtSlotClock(start)} - ${endClock} WIB (${dayLabel}) \u00B7 ${cond}${tp != null ? `, ${fmtNumber(tp, 1)} mm` : ""}`;
}

export function WeatherPage() {
  const status = useDroneStore((state) => state.status);
  const weatherUseManual = useSettingsStore((state) => state.weatherUseManual);
  const weatherLat = useSettingsStore((state) => state.weatherLat);
  const weatherLon = useSettingsStore((state) => state.weatherLon);

  const [activeTab, setActiveTab] = useState<TabKey>("compass");
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(-1);

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid = manualFilled && Number.isFinite(manualLat) && Number.isFinite(manualLon) && isValidCoord(manualLat, manualLon);
  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const droneValid = droneLat != null && droneLon != null && isValidCoord(droneLat, droneLon);
  const usingDefault = !weatherUseManual && !droneValid;
  const lat = weatherUseManual ? (manualValid ? manualLat : null) : (droneValid ? (droneLat as number) : DEFAULT_MAP_CENTER.lat);
  const lon = weatherUseManual ? (manualValid ? manualLon : null) : (droneValid ? (droneLon as number) : DEFAULT_MAP_CENTER.lon);

  const weather = useWeather(lat, lon);
  const current = pickCurrentSlot(weather.slots);

  const currentIndex = useMemo(() => {
    if (!current) return weather.slots.length > 0 ? 0 : -1;
    const idx = weather.slots.findIndex((s) => s === current);
    if (idx >= 0) return idx;
    const ms = slotMs(current);
    const idx2 = weather.slots.findIndex((s) => slotMs(s) === ms);
    return idx2 >= 0 ? idx2 : 0;
  }, [weather.slots, current]);

  useEffect(() => {
    if (weather.slots.length === 0) { setSelectedSlotIndex(-1); return; }
    setSelectedSlotIndex((prev) => (prev >= 0 && prev < weather.slots.length ? prev : currentIndex));
  }, [weather.slots, currentIndex]);

  const selectedSlot = (selectedSlotIndex >= 0 && selectedSlotIndex < weather.slots.length)
    ? weather.slots[selectedSlotIndex]
    : current;

  const trendSlots = useMemo(() => {
    const now = Date.now();
    const upcoming: { slot: BmkgSlot; index: number }[] = [];
    weather.slots.forEach((slot, index) => {
      const ms = slotMs(slot);
      if (!Number.isNaN(ms) && ms >= now - 3 * 60 * 60 * 1000) upcoming.push({ slot, index });
    });
    const base = upcoming.length > 0 ? upcoming : weather.slots.map((slot, index) => ({ slot, index }));
    return base.slice(0, 8);
  }, [weather.slots]);

  const risk = overallLevel(selectedSlot);
  const riskReasons = reasonsFor(selectedSlot);
  const riskSummary = riskReasons.length > 0 ? riskReasons.join(" & ") : "Kondisi cuaca mendukung penerbangan.";

  const locationLabel = weatherUseManual ? "LOKASI MANUAL" : (weather.source === "default" || usingDefault ? "LOKASI DEFAULT" : "GPS DRONE");
  const loading = weather.status === "loading";
  const place = weather.location;

  const droneDistance = useMemo(() => {
    if (droneValid && droneLat != null && droneLon != null && lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
      return distanceKm(droneLat, droneLon, lat, lon);
    }
    if (typeof place?.distance === "number" && Number.isFinite(place.distance)) return place.distance;
    return null;
  }, [droneValid, droneLat, droneLon, lat, lon, place?.distance]);

  const IconMain = weatherIcon(selectedSlot);
  const safeWindow = useMemo(() => findSafeWindow(weather.slots, Math.max(0, selectedSlotIndex)), [weather.slots, selectedSlotIndex]);

  const badge = (level: RiskLevel): ReactNode => <span className={`w-badge is-${level}`}>&bull; {levelLabel(level).toUpperCase()}</span>;
  const statusPill = (level: RiskLevel): ReactNode => <span className={`w-pill is-${level}`}>{level === "bad" ? "Bahaya" : level === "warn" ? "Waspada" : "Aman"}</span>;
  const riskPill = (level: RiskLevel): ReactNode => <span className={`w-pill is-${level}`}>{levelLabelFlight(level)}</span>;

  const wind = selectedSlot?.ws ?? null;
  const windDir = windDirLabel(selectedSlot);
  const windDeg = selectedSlot?.wd_deg ?? null;
  const rain = selectedSlot?.tp ?? null;
  const hum = selectedSlot?.hu ?? null;
  const cloud = selectedSlot?.tcc ?? null;
  const thunder = selectedSlot?.weather ?? null;
  const vis = selectedSlot?.vs_text ?? (selectedSlot?.vs != null ? `${fmtNumber(selectedSlot.vs, 0)} m` : null);

  const windBar = wind == null ? 0 : clamp((wind / 25) * 100, 0, 100);
  const rainBar = rain == null ? 0 : clamp((rain / 0.5) * 100, 0, 100);
  const thunderBar = thunder != null && thunder >= 95 ? 100 : 0;
  const humBar = hum == null ? 0 : clamp((hum / 90) * 100, 0, 100);

  return (
    <CommandShell
      contextTitle="Cuaca & Meteorologi"
      contextSub={<>Prakiraan BMKG &amp; Evaluasi Risiko Penerbangan &middot; Slot 3-Jam</>}
      mainClassName="command-main--weather"
    >
      <div className="weather-ops">

        <section className="weather-col" aria-label="Kondisi stasiun dan lokasi">
          <article className="weather-card">
            <div className="weather-card-head">
              <div className="w-head-spacer" aria-hidden="true" />
              <h2>Kondisi Stasiun &amp; Lokasi</h2>
              <span className={`w-badge ${weatherUseManual ? "is-neutral" : "is-ok"}`}>&bull; {locationLabel}</span>
            </div>

            <div className="w-location-block">
              <div className="w-location-top">
                <div className="w-location-name">
                  <MapPin size={14} />
                  <span>{place ? `${place.desa || place.kecamatan || "Lokasi"}, ${place.kecamatan || place.kotkab || "-"}` : (weather.status === "loading" ? "Memuat lokasi..." : "Lokasi belum tersedia")}</span>
                </div>
              </div>
              <div className="w-location-sub">
                {lat != null && lon != null ? fmtCoord(lat, lon) : "--"}
                <span className="w-dot">&middot;</span>
                {droneDistance != null ? `${droneDistance < 1 ? `${fmtNumber(droneDistance * 1000, 0)} m` : `${fmtNumber(droneDistance, 1)} km`} dari drone` : "-- dari drone"}
              </div>
              <div className="w-actions">
                <button type="button" className="w-btn" onClick={weather.reload} disabled={loading || lat === null || lon === null}>
                  <RefreshCw size={13} className={loading ? "spin" : ""} />
                  <span>{loading ? "Memuat..." : "Muat Ulang"}</span>
                </button>
                <Link className="w-btn" to="/settings">Atur Lokasi</Link>
              </div>
              {weatherUseManual && !manualValid ? <div className="w-inline-warn">Koordinat manual belum valid. Buka Atur Lokasi.</div> : null}
              {usingDefault ? <div className="w-inline-note">GPS drone belum tersedia. Menampilkan lokasi default ITENAS Bandung.</div> : null}
              {weather.status === "error" ? <div className="w-inline-error">{weather.error || "Gagal memuat data BMKG."}</div> : null}
            </div>

            <div className="w-main-weather">
              <div className="w-main-icon"><IconMain size={44} strokeWidth={1.6} /></div>
              <div className="w-main-readout">
                <div className="w-temp">{selectedSlot?.t != null ? <>{fmtNumber(selectedSlot.t, 0)}&deg;C</> : "--"}</div>
                <div className="w-cond">{selectedSlot?.weather_desc ?? "Belum ada data"}</div>
                <div className="w-time">{slotClock(selectedSlot)} WIB <span className="w-dot">&middot;</span> {fmtDayLong(selectedSlot)}</div>
              </div>
            </div>

            <div className={`w-flight-banner is-${risk}`}>
              <div className="w-flight-banner-title">
                {risk === "bad" ? "Tidak disarankan terbang" : risk === "warn" ? "Waspada untuk terbang" : "Aman untuk terbang"}
              </div>
              <div className="w-flight-banner-sub">{riskSummary}</div>
            </div>

            <div className="w-atmo-grid">
              <div className="w-atmo-card">
                <div className="w-atmo-icon"><CloudRain size={16} /></div>
                <div className="w-atmo-body">
                  <span className="w-atmo-label">Curah Hujan</span>
                  <strong className="w-atmo-value">{rain == null ? "--" : <>{fmtNumber(rain, 1)} <small>mm</small></>}</strong>
                  <span className="w-atmo-note">{rainIntensity(rain)}</span>
                </div>
              </div>
              <div className="w-atmo-card">
                <div className="w-atmo-icon"><Droplets size={16} /></div>
                <div className="w-atmo-body">
                  <span className="w-atmo-label">Kelembapan</span>
                  <strong className="w-atmo-value">{hum == null ? "--" : <>{fmtNumber(hum, 0)}<small>%</small></>}</strong>
                  <span className="w-atmo-note">{humidityNote(hum)}</span>
                </div>
              </div>
              <div className="w-atmo-card">
                <div className="w-atmo-icon"><Cloud size={16} /></div>
                <div className="w-atmo-body">
                  <span className="w-atmo-label">Tutupan Awan</span>
                  <strong className="w-atmo-value">{cloud == null ? "--" : <>{fmtNumber(cloud, 0)}<small>%</small></>}</strong>
                  <span className="w-atmo-note">{cloudNote(cloud)}</span>
                </div>
              </div>
            </div>

            <div className="w-source">Sumber: BMKG <span className="w-dot">&middot;</span> Rilis {fmtAnalysis(selectedSlot?.analysis_date)}</div>
          </article>
        </section>

        <section className="weather-col" aria-label="Angin, tren, dan evaluasi risiko">
          <article className="weather-card weather-card-top-mid">
            <div className="weather-card-head">
              <div className="w-head-spacer" aria-hidden="true" />
              <h2>Angin, Visibilitas &amp; Tren</h2>
              <span className="w-badge is-neutral">&bull; {activeTab === "compass" ? `${wind == null ? "--" : fmtNumber(wind, 1)} KM/JAM` : `${trendSlots.length} SLOT`}</span>
            </div>

            <div className="w-tabs" role="tablist" aria-label="Tampilan angin dan tren">
              <button type="button" role="tab" aria-selected={activeTab === "compass"} className={`w-tab ${activeTab === "compass" ? "active" : ""}`} onClick={() => setActiveTab("compass")}>
                <Compass size={14} /><span>Kompas Angin</span>
              </button>
              <button type="button" role="tab" aria-selected={activeTab === "trend"} className={`w-tab ${activeTab === "trend" ? "active" : ""}`} onClick={() => setActiveTab("trend")}>
                <Activity size={14} /><span>Grafik Tren 24J</span>
              </button>
            </div>

            {activeTab === "compass" ? (
              <div className="w-compass-layout">
                <div className="w-compass-dial">
                  <svg viewBox="0 0 220 220" className="w-compass-svg" aria-label="Kompas arah angin">
                    <defs>
                      <marker id="windArrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse">
                        <path d="M0,0 L8,4 L0,8 z" className="w-compass-arrow-fill" fill="#4D7C5B" />
                      </marker>
                    </defs>
                    <circle className="w-compass-face" cx="110" cy="110" r="92" fill="#FBFCFA" stroke="#DCE6DD" strokeWidth="1.5" />
                    <circle className="w-compass-ring" cx="110" cy="110" r="74" fill="none" stroke="#E6ECE7" strokeWidth="1" />
                    <circle className="w-compass-ring" cx="110" cy="110" r="54" fill="none" stroke="#EDF1EE" strokeWidth="1" />
                    <circle className="w-compass-ring" cx="110" cy="110" r="34" fill="none" stroke="#EDF1EE" strokeWidth="1" />
                    {[0,30,60,90,120,150,180,210,240,270,300,330].map((deg) => {
                      const rad = (deg - 90) * Math.PI / 180;
                      const major = deg % 90 === 0;
                      const r1 = major ? 82 : 86;
                      const r2 = 92;
                      return <line key={deg} className={major ? "w-compass-tick-major" : "w-compass-tick"} x1={110 + r1 * Math.cos(rad)} y1={110 + r1 * Math.sin(rad)} x2={110 + r2 * Math.cos(rad)} y2={110 + r2 * Math.sin(rad)} stroke={major ? "#94A3B8" : "#CBD5C8"} strokeWidth={major ? 1.5 : 1} />;
                    })}
                    <text className="w-compass-cardinal" x="110" y="14" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">N</text>
                    <text className="w-compass-cardinal" x="208" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">E</text>
                    <text className="w-compass-cardinal" x="110" y="214" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">S</text>
                    <text className="w-compass-cardinal" x="12" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">W</text>
                    {windDeg != null && Number.isFinite(windDeg) ? (() => {
                      const rad = (windDeg - 90) * Math.PI / 180;
                      const tail = 42;
                      const tip = 52;
                      const x1 = 110 - tail * Math.cos(rad);
                      const y1 = 110 - tail * Math.sin(rad);
                      const x2 = 110 + tip * Math.cos(rad);
                      const y2 = 110 + tip * Math.sin(rad);
                      return (
                        <g>
                          <line className="w-compass-arrow" x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4D7C5B" strokeWidth="3" strokeLinecap="round" markerEnd="url(#windArrow)" />
                          <circle className="w-compass-arrow-dot" cx={110} cy={110} r="5" fill="#4D7C5B" />
                          <circle className="w-compass-arrow-hole" cx={110} cy={110} r="2.5" fill="#F8FAF8" />
                        </g>
                      );
                    })() : (
                      <g>
                        <circle className="w-compass-arrow-dot" cx="110" cy="110" r="5" fill="#94A3B8" />
                        <text className="w-compass-na" x="110" y="138" textAnchor="middle" fontSize="9" fill="#94A3B8">Arah --</text>
                      </g>
                    )}
                    <text className="w-compass-speed" x="110" y="106" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0F172A">{wind == null ? "--" : fmtNumber(wind, 1)}</text>
                    <text className="w-compass-unit" x="110" y="120" textAnchor="middle" fontSize="9" fill="#64748B">km/jam</text>
                  </svg>
                  <div className="w-compass-dir">
                    {windDir} <span className="w-dot">&middot;</span> {windDeg == null ? "--" : <>{fmtNumber(windDeg, 0)}&deg;</>}
                  </div>
                </div>

                <div className="w-compass-stats">
                  <div className="w-stat-card">
                    <span className="w-stat-label">Arah Angin</span>
                    <strong className="w-stat-value">{windDir} {windDeg == null ? "" : <span className="w-stat-deg">{fmtNumber(windDeg, 0)}&deg;</span>}</strong>
                    <span className="w-stat-sub">{wind == null ? "--" : `${fmtNumber(wind, 1)} km/jam dari ${windDir}`}</span>
                  </div>
                  <div className="w-stat-card">
                    <span className="w-stat-label">Jarak Pandang</span>
                    <strong className="w-stat-value">{vis ?? "--"}</strong>
                    <span className="w-stat-sub">{vis ? "Visibilitas terlapor BMKG" : "Tidak tersedia di payload BMKG"}</span>
                  </div>
                  <div className="w-stat-card">
                    <span className="w-stat-label">Status Angin</span>
                    <div className="w-stat-badge-row">{statusPill(windLevel(wind))}</div>
                    <span className="w-stat-sub">Batas aman operasi &lt; 25 km/jam</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-trend-layout">
                <div className="w-trend-legend">
                  <span><i style={{ background: "#6f8f72" }} /> Suhu (&deg;C)</span>
                  <span><i style={{ background: "#93b7d6" }} className="is-bar" /> Curah Hujan (mm)</span>
                </div>
                <div className="w-trend-chart-wrap">
                  {trendSlots.length > 0 ? (() => {
                    const temps = trendSlots.map((x) => (typeof x.slot.t === "number" ? x.slot.t : null));
                    const rains = trendSlots.map((x) => (typeof x.slot.tp === "number" ? x.slot.tp : null));
                    const tVals = temps.filter((v): v is number => v != null);
                    const rVals = rains.filter((v): v is number => v != null);
                    const tMin = tVals.length ? Math.min(...tVals) - 2 : 20;
                    const tMax = tVals.length ? Math.max(...tVals) + 2 : 35;
                    const rMax = Math.max(1, ...(rVals.length ? rVals : [1])) * 1.2;
                    const W = 520; const H = 180; const pad = { l: 34, r: 34, t: 10, b: 24 };
                    const iw = W - pad.l - pad.r; const ih = H - pad.t - pad.b;
                    const xFor = (i: number) => pad.l + (i * iw) / Math.max(1, trendSlots.length - 1);
                    const yT = (v: number) => pad.t + (1 - (v - tMin) / Math.max(1, tMax - tMin)) * ih;
                    const yR = (v: number) => pad.t + (1 - v / rMax) * ih;
                    // build proper path with breaks
                    let tD = ""; let open = false;
                    temps.forEach((v, i) => { if (v == null) { open = false; return; } tD += `${open ? "L" : "M"}${xFor(i).toFixed(1)} ${yT(v).toFixed(1)} `; open = true; });
                    const barW = Math.min(28, (iw / Math.max(1, trendSlots.length)) * 0.45);
                    return (
                      <svg viewBox={`0 0 ${W} ${H}`} className="w-trend-svg" role="img" aria-label="Grafik tren suhu dan curah hujan 24 jam">
                        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
                          const y = pad.t + p * ih;
                          const tLabel = (tMax - p * (tMax - tMin)).toFixed(0);
                          const rLabel = (rMax * (1 - p)).toFixed(1);
                          return (
                            <g key={p}>
                              <line x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="#E6ECE7" strokeDasharray="4 4" />
                              <text x={pad.l - 6} y={y + 3} textAnchor="end" fontSize="8" fill="#64748B">{tLabel}</text>
                              <text x={W - pad.r + 6} y={y + 3} textAnchor="start" fontSize="8" fill="#93A8B8">{rLabel}</text>
                            </g>
                          );
                        })}
                        {rains.map((v, i) => {
                          if (v == null) return null;
                          const x = xFor(i) - barW / 2;
                          const y = yR(v);
                          const h = pad.t + ih - y;
                          const isSel = trendSlots[i]?.index === selectedSlotIndex;
                          return <rect key={i} x={x} y={y} width={barW} height={Math.max(0, h)} rx="3" fill={isSel ? "#6EA0C8" : "#B9D3E5"} opacity={isSel ? 1 : 0.85} />;
                        })}
                        {tD ? <path d={tD.trim()} fill="none" stroke="#6f8f72" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" /> : null}
                        {temps.map((v, i) => {
                          if (v == null) return null;
                          const isSel = trendSlots[i]?.index === selectedSlotIndex;
                          return <circle key={i} cx={xFor(i)} cy={yT(v)} r={isSel ? 3.5 : 2.5} fill={isSel ? "#4D7C5B" : "#6f8f72"} stroke="#fff" strokeWidth="1" />;
                        })}
                        {trendSlots.map((s, i) => (
                          <text key={i} x={xFor(i)} y={H - 6} textAnchor="middle" fontSize="8" fill={s.index === selectedSlotIndex ? "#334155" : "#64748B"} fontWeight={s.index === selectedSlotIndex ? 700 : 400}>{slotClock(s.slot)}</text>
                        ))}
                      </svg>
                    );
                  })() : <div className="w-empty-chart">Belum ada data tren 24 jam.</div>}
                </div>

                <div className="w-slot-chips">
                  {trendSlots.map((s) => {
                    const active = s.index === selectedSlotIndex;
                    return (
                      <button key={s.index} type="button" className={`w-slot-chip ${active ? "active" : ""}`} onClick={() => setSelectedSlotIndex(s.index)}>
                        <span className="w-slot-chip-time">{slotClock(s.slot)}</span>
                        <span className="w-slot-chip-temp">{s.slot.t != null ? <>{fmtNumber(s.slot.t, 0)}&deg;</> : "--"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </article>

          <article className="weather-card weather-card-bottom-mid">
            <div className="weather-card-head">
              <div className="w-head-spacer" aria-hidden="true" />
              <h2>Evaluasi Risiko Terbang</h2>
              {badge(risk)}
            </div>

            <div className={`w-risk-summary is-${risk}`}>
              <div className="w-risk-summary-title">
                {risk === "bad" ? "Tidak Disarankan Terbang" : risk === "warn" ? "Waspada Sebelum Terbang" : "Aman Untuk Terbang"}
                <span className="w-dot">&middot;</span>
                <span className="w-risk-summary-cond">{selectedSlot?.weather_desc ?? "Kondisi belum tersedia"}</span>
              </div>
              <div className="w-risk-summary-sub">{riskSummary}</div>
            </div>

            <div className="w-risk-bars">
              <div className="w-risk-row">
                <div className="w-risk-row-top"><span>Kecepatan Angin</span><span className="w-risk-row-val">{wind == null ? "--" : `${fmtNumber(wind, 1)} / 25.0 km/jam`}</span>{statusPill(windLevel(wind))}</div>
                <div className="w-risk-track"><i className={`is-${windLevel(wind)}`} style={{ width: `${windBar}%` }} /></div>
              </div>
              <div className="w-risk-row">
                <div className="w-risk-row-top"><span>Curah Hujan</span><span className="w-risk-row-val">{rain == null ? "--" : `${fmtNumber(rain, 1)} / 0.5 mm`}</span>{statusPill(rainLevel(rain))}</div>
                <div className="w-risk-track"><i className={`is-${rainLevel(rain)}`} style={{ width: `${rainBar}%` }} /></div>
              </div>
              <div className="w-risk-row">
                <div className="w-risk-row-top"><span>Potensi Petir</span><span className="w-risk-row-val">{thunder == null ? "--" : (thunder >= 95 ? "Terdeteksi" : "Tidak Ada")}</span>{statusPill(thunderLevel(thunder))}</div>
                <div className="w-risk-track"><i className={`is-${thunderLevel(thunder)}`} style={{ width: `${thunderBar}%` }} /></div>
              </div>
              <div className="w-risk-row">
                <div className="w-risk-row-top"><span>Kelembapan Udara</span><span className="w-risk-row-val">{hum == null ? "--" : `${fmtNumber(hum, 0)}% / 90%`}</span>{statusPill(humidityLevel(hum))}</div>
                <div className="w-risk-track"><i className={`is-${humidityLevel(hum)}`} style={{ width: `${humBar}%` }} /></div>
              </div>
            </div>

            <div className="w-safe-window">
              <Sun size={14} />
              <span>{safeWindow}</span>
            </div>
          </article>
        </section>

        <section className="weather-col" aria-label="Jadwal prakiraan 3 jam">
          <article className="weather-card weather-card-schedule">
            <div className="weather-card-head">
              <div className="w-head-spacer" aria-hidden="true" />
              <h2>Jadwal Prakiraan 3-Jam</h2>
              <span className="w-badge is-neutral">&bull; {weather.slots.length} SLOT</span>
            </div>

            <div className="w-table-wrap">
              <table className="w-table">
                <thead>
                  <tr>
                    <th className="col-time">WAKTU</th>
                    <th className="col-cond">KONDISI</th>
                    <th className="col-temp">SUHU</th>
                    <th className="col-wind">ANGIN &amp; HUJAN</th>
                    <th className="col-risk">RISIKO</th>
                  </tr>
                </thead>
              </table>
              <div className="w-table-body">
                {weather.slots.length === 0 ? (
                  <div className="w-empty">{loading ? "Memuat prakiraan BMKG..." : "Belum ada prakiraan untuk lokasi ini."}</div>
                ) : (
                  <table className="w-table">
                    <tbody>
                      {weather.slots.map((slot, index) => {
                        const r = overallLevel(slot);
                        const active = index === selectedSlotIndex;
                        const RowIcon = weatherIcon(slot);
                        return (
                          <tr key={slot.datetime ?? slot.local_datetime ?? index} className={active ? "is-selected" : ""} onClick={() => setSelectedSlotIndex(index)}>
                            <td className="col-time">
                              <div className="w-time-cell">
                                <strong>{slotClock(slot)}</strong>
                                <span>{fmtDayLong(slot)}</span>
                              </div>
                            </td>
                            <td className="col-cond">
                              <div className="w-cond-cell">
                                <RowIcon size={14} />
                                <span>{slot.weather_desc ?? "--"}</span>
                              </div>
                            </td>
                            <td className="col-temp">{slot.t != null ? <>{fmtNumber(slot.t, 0)}&deg;C</> : "--"}</td>
                            <td className="col-wind">
                              <div className="w-windrain-cell">
                                <span>{slot.ws != null ? `${fmtNumber(slot.ws, 1)} km/j ${slot.wd ?? compassFromDeg(slot.wd_deg) ?? "-"}` : "--"}</span>
                                <span className="w-dot">&middot;</span>
                                <span>{slot.tp != null ? `${fmtNumber(slot.tp, 1)} mm` : "--"}</span>
                              </div>
                            </td>
                            <td className="col-risk">{riskPill(r)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="w-source w-source-bottom">Sumber: BMKG <span className="w-dot">&middot;</span> {place ? `${place.kotkab || place.provinsi || "Lokasi terpilih"}` : "Lokasi belum dipilih"}</div>
          </article>
        </section>

      </div>
    </CommandShell>
  );
}
