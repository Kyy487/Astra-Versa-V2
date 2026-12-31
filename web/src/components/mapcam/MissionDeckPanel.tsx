import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { WeatherState } from "../../hooks/useWeather";
import type { SeedStatus } from "../../types";
import type { FlightSummary } from "../../utils/flight";
import { fmtNumber } from "../../utils/format";
import { assessSlot, compassFromDeg, fmtSlotClock, pickCurrentSlot } from "../../utils/weather";
import { SeedProgressRing } from "../shared/SeedProgressRing";
import { WindCompassMini } from "../shared/WindCompassMini";

export type ExportKind = "pdf" | "excel" | "csv" | "json" | "kml";

export interface MissionDeckPanelProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  weather: WeatherState;
  summary: FlightSummary;
  pointsCount: number;
  dropsCount: number;
  canExport: boolean;
  onExport: (kind: ExportKind) => void;
  seed: SeedStatus | null | undefined;
  backendOnline: boolean;
  canDrop: boolean;
  dropDisabledReason: string;
  dropHold: number;
  dropBusy: boolean;
  onStartHold: () => void;
  onCancelHold: () => void;
}

function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return "--";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}

export function MissionDeckPanel({
  collapsed,
  onToggleCollapse,
  weather,
  summary,
  pointsCount,
  dropsCount,
  canExport,
  onExport,
  seed,
  backendOnline,
  canDrop,
  dropDisabledReason,
  dropHold,
  dropBusy,
  onStartHold,
  onCancelHold,
}: MissionDeckPanelProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!exportRef.current?.contains(event.target as Node)) setExportOpen(false);
    };
    const onKey = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [exportOpen]);

  if (collapsed) {
    return (
      <button
        type="button"
        className="mc-deck-reopen"
        onClick={onToggleCollapse}
        aria-label="Buka panel Mission Deck"
      >
        <span>MISSION DECK</span>
        <span aria-hidden="true">&rsaquo;</span>
      </button>
    );
  }

  const slot = pickCurrentSlot(weather.slots);
  const risk = assessSlot(slot);

  const tempText = slot?.t != null && Number.isFinite(slot.t) ? `${Math.round(slot.t)}°C` : "--°C";
  const descText =
    slot?.weather_desc ??
    (weather.status === "loading"
      ? "Memuat BMKG..."
      : weather.status === "error"
        ? "Gagal memuat BMKG"
        : "Menunggu data");
  const updateText = slot ? `Update ${fmtSlotClock(slot)} WIB` : "Update --:-- WIB";
  const windSpeed = slot?.ws != null && Number.isFinite(slot.ws) ? `${slot.ws.toFixed(1)} km/jam` : "--";
  const windDir = slot?.wd ?? compassFromDeg(slot?.wd_deg) ?? "";
  const windDeg = slot?.wd_deg != null && Number.isFinite(slot.wd_deg) ? slot.wd_deg : null;
  const humidityText = slot?.hu != null && Number.isFinite(slot.hu) ? `${Math.round(slot.hu)}%` : "--";
  const locationText =
    [weather.location?.desa, weather.location?.kecamatan, weather.location?.kotkab]
      .filter(Boolean)
      .join(", ") || "ITENAS Bandung";

  const decision = !slot
    ? { label: weather.status === "error" ? "DATA TIDAK TERSEDIA" : "MENUNGGU BMKG", cls: "is-muted" }
    : risk.level === "ok"
      ? { label: "AMAN UNTUK TERBANG", cls: "is-safe" }
      : risk.level === "warn"
        ? { label: "WASPADA TERBANG", cls: "is-warn" }
        : { label: "TIDAK AMAN TERBANG", cls: "is-bad" };

  const remaining = seed?.remaining ?? null;
  const loaded = seed?.loaded ?? null;
  const hasSeed = remaining !== null && loaded !== null;
  const seedPct = hasSeed && loaded > 0 ? Math.min(100, Math.max(0, (remaining / loaded) * 100)) : null;

  const dropStatus = !backendOnline
    ? { label: "OFFLINE / TERKUNCI", cls: "is-muted" }
    : !hasSeed
      ? { label: "STANDBY", cls: "is-muted" }
      : remaining > 0
        ? { label: "SIAP / READY", cls: "is-ready" }
        : { label: "BENIH KOSONG", cls: "is-danger" };

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !canDrop) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    onStartHold();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onStartHold();
    } else if (event.key === "Escape") {
      onCancelHold();
    }
  }

  function handleKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      onCancelHold();
    }
  }

  return (
    <aside className="mc-hud-panel mc-mission-deck" aria-label="Mission deck UAV-016">
      <div className="mc-deck-head">
        <h2>MISSION DECK // UAV-016</h2>
        <button
          type="button"
          className="mc-micro-btn"
          onClick={onToggleCollapse}
          aria-label="Ciutkan Mission Deck"
        >
          &lsaquo; COLLAPSE
        </button>
      </div>

      <div className="mc-deck-scroll">
        {/* Section 1: CUACA // BMKG */}
        <section className="mc-deck-sec" aria-label="Cuaca BMKG">
          <div className="mc-sec-head">
            <h3>CUACA // BMKG</h3>
            <button
              type="button"
              className="mc-sec-link"
              onClick={weather.reload}
              title="Muat ulang prakiraan BMKG"
            >
              MUAT ULANG
            </button>
          </div>

          <div className="mc-wx-top">
            <div className="mc-wx-left">
              <strong className="mc-wx-temp gcs-mono-num">{tempText}</strong>
              <span className="mc-wx-desc">{descText}</span>
              <span className="mc-wx-upd gcs-mono-num">{updateText}</span>
            </div>

            <div className="mc-wx-right">
              <div className="mc-wx-wind-meta">
                <span className="ov-metric-k">WIND</span>
                <strong className="gcs-mono-num">
                  {windSpeed}
                  {windDir ? ` ${windDir}` : ""}
                </strong>
                <span className="mc-wx-hu gcs-mono-num">Kelembapan: {humidityText}</span>
              </div>
              <WindCompassMini windDeg={windDeg} size={42} />
            </div>
          </div>

          <p className="mc-wx-place" title={locationText}>{locationText}</p>

          <div className="mc-wx-badge-row">
            <span className={`ov-weather-decision ${decision.cls}`}>
              <i aria-hidden="true" />
              {decision.label}
            </span>
          </div>
        </section>

        {/* Section 2: RINGKASAN MISI */}
        <section className="mc-deck-sec" aria-label="Ringkasan misi">
          <div className="mc-sec-head">
            <h3>RINGKASAN MISI</h3>
            <div className="mc-export-wrap" ref={exportRef}>
              <button
                type="button"
                className="mc-micro-btn"
                aria-haspopup="menu"
                aria-expanded={exportOpen}
                onClick={() => setExportOpen((v) => !v)}
              >
                Ekspor Misi &#9662;
              </button>
              {exportOpen ? (
                <div className="mc-export-menu" role="menu" aria-label="Format ekspor misi">
                  <button type="button" role="menuitem" disabled={!canExport} onClick={() => { setExportOpen(false); onExport("pdf"); }}>
                    Ekspor PDF
                  </button>
                  <button type="button" role="menuitem" disabled={!canExport} onClick={() => { setExportOpen(false); onExport("excel"); }}>
                    Ekspor Excel
                  </button>
                  <button type="button" role="menuitem" disabled={!canExport} onClick={() => { setExportOpen(false); onExport("csv"); }}>
                    Ekspor CSV
                  </button>
                  <button type="button" role="menuitem" disabled={!canExport} onClick={() => { setExportOpen(false); onExport("json"); }}>
                    Ekspor JSON
                  </button>
                  <button type="button" role="menuitem" disabled={!canExport} onClick={() => { setExportOpen(false); onExport("kml"); }}>
                    Ekspor KML
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="mc-summary-2x2">
            <div className="mc-sum-cell">
              <span className="ov-metric-k">TITIK RUTE</span>
              <strong className="gcs-mono-num">{pointsCount > 0 ? pointsCount : "--"}</strong>
            </div>
            <div className="mc-sum-cell">
              <span className="ov-metric-k">JARAK TOTAL</span>
              <strong className="gcs-mono-num">{pointsCount > 1 ? formatDistance(summary.distance_km) : "--"}</strong>
            </div>
            <div className="mc-sum-cell">
              <span className="ov-metric-k">JUMLAH DROP</span>
              <strong className="gcs-mono-num">{dropsCount}</strong>
            </div>
            <div className="mc-sum-cell">
              <span className="ov-metric-k">ALTITUDE MAKS</span>
              <strong className="gcs-mono-num">
                {summary.max_alt === null ? "--" : `${fmtNumber(summary.max_alt, 1)} m`}
              </strong>
            </div>
          </div>
        </section>

        {/* Section 3: KONTROL DROP BENIH */}
        <section className="mc-deck-sec mc-deck-sec--drop" aria-label="Kontrol drop benih">
          <div className="mc-sec-head">
            <h3>KONTROL DROP BENIH</h3>
          </div>

          <div className="mc-drop-ring-row">
            <SeedProgressRing percent={seedPct} size={54} />
            <div className="mc-drop-ring-copy">
              <strong className="gcs-mono-num">
                {hasSeed ? `${Math.round(remaining)} / ${Math.round(loaded)}` : "-- / --"}
                <small> butir</small>
              </strong>
              <span className="ov-metric-k">SISA BENIH</span>
            </div>
          </div>

          <div className="mc-drop-status-row">
            <span className="ov-metric-k">STATUS</span>
            <strong className={`gcs-mono-num ${dropStatus.cls}`}>{dropStatus.label}</strong>
          </div>

          <button
            type="button"
            className={`ov-drop-hold-btn mc-drop-hold-btn${dropHold > 0 ? " is-holding" : ""}`}
            disabled={!canDrop}
            aria-label="Tahan Space 1,5 detik untuk drop benih"
            title={dropDisabledReason || "Tahan tombol ini atau tekan Space 1,5 detik untuk drop benih"}
            onPointerDown={handlePointerDown}
            onPointerUp={onCancelHold}
            onPointerLeave={onCancelHold}
            onPointerCancel={onCancelHold}
            onBlur={onCancelHold}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
          >
            <span
              className="ov-drop-hold-fill"
              style={{ transform: `scaleX(${dropHold})` }}
              aria-hidden="true"
            />
            <span className="ov-drop-hold-label">
              {dropBusy
                ? "[MENGIRIM DROP...]"
                : dropHold > 0
                  ? `[MENAHAN ${Math.round(dropHold * 100)}% · LEPAS BATAL]`
                  : "[TAHAN SPACE 1.5s · DROP BENIH]"}
            </span>
          </button>
        </section>
      </div>
    </aside>
  );
}
