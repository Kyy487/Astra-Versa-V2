import { RefreshCw } from "lucide-react";
import type { BmkgLocation, BmkgSlot } from "../../api/bmkg";
import { fmtAnalysis, fmtSlotClock, fmtSlotDay } from "../../utils/weather";
import {
  findLongestSafeWindow,
  overallLevel,
  riskLabelFlight,
  windCardinalEn,
} from "./weatherMetrics";

export interface ForecastMatrixPanelProps {
  location: BmkgLocation | null;
  usingDefault: boolean;
  lat: number | null;
  lon: number | null;
  loading: boolean;
  error: string | null;
  slots: BmkgSlot[];
  selectedSlotIndex: number;
  analysisDate: string | null | undefined;
  onSelectSlot: (index: number) => void;
  onReload: () => void;
  onOpenLocationModal: () => void;
}

export function ForecastMatrixPanel({
  location,
  usingDefault,
  lat,
  lon,
  loading,
  error,
  slots,
  selectedSlotIndex,
  analysisDate,
  onSelectSlot,
  onReload,
  onOpenLocationModal,
}: ForecastMatrixPanelProps) {
  const safeWindow = findLongestSafeWindow(slots);

  const regionName = (() => {
    if (!location) return loading ? "Memuat lokasi BMKG..." : "Lokasi belum tersedia";
    const parts = [location.desa, location.kecamatan].filter((p) => Boolean(p && p.trim()));
    const base = parts.length > 0 ? parts.join(", ") : location.kotkab || "Lokasi Terpilih";
    if (usingDefault && !base.toUpperCase().includes("ITENAS")) {
      return `${base} · ITENAS`;
    }
    return base;
  })();

  const coordText =
    lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)
      ? `[${lat.toFixed(6)}, ${lon.toFixed(6)}]`
      : "[--, --]";

  const cityName = location?.kotkab || location?.provinsi || "Kota Bandung";
  const releaseStr = fmtAnalysis(analysisDate);

  return (
    <aside className="wx-right-rail" aria-label="Lokasi dan matriks prakiraan 3 jam BMKG">
      {/* A. Header Lokasi & Kontrol */}
      <header className="wx-loc-header">
        <h2 className="wx-loc-title" title={regionName}>
          {regionName}
        </h2>

        <div className="wx-loc-bar">
          <span className="wx-loc-coords gcs-mono-num">{coordText}</span>
          <div className="wx-loc-actions">
            <button
              type="button"
              className="wx-action-btn gcs-mono-num"
              onClick={onReload}
              disabled={loading || lat == null || lon == null}
            >
              <RefreshCw size={11} className={loading ? "wx-spin" : ""} aria-hidden="true" />
              <span>{loading ? "Memuat..." : "Muat Ulang"}</span>
            </button>
            <button
              type="button"
              className="wx-action-btn gcs-mono-num"
              onClick={onOpenLocationModal}
            >
              <span>Atur Lokasi</span>
            </button>
          </div>
        </div>

        {error ? (
          <div className="wx-inline-err" role="alert">
            {error}
          </div>
        ) : null}

        <div className={`wx-safe-banner gcs-mono-num${safeWindow.found ? " is-ok" : " is-warn"}`}>
          <span className="wx-safe-k">JENDELA AMAN:</span>
          <span className="wx-safe-v">{safeWindow.text}</span>
        </div>
      </header>

      {/* B. Matriks Jadwal Prakiraan 3-Jam */}
      <section className="wx-matrix-section" aria-label="Jadwal prakiraan per 3 jam">
        <div className="wx-matrix-head">
          <h3 className="wx-matrix-title gcs-mono-num">
            JADWAL PRAKIRAAN 3-JAM // {slots.length} SLOT (BMKG)
          </h3>
        </div>

        {slots.length === 0 ? (
          <div className="wx-matrix-empty">
            {loading ? "Memuat slot prakiraan BMKG..." : "Belum ada data prakiraan BMKG untuk lokasi ini."}
          </div>
        ) : (
          <div className="wx-matrix-list" role="listbox" aria-label="Daftar slot prakiraan 3 jam">
            {slots.map((slot, index) => {
              const level = overallLevel(slot);
              const active = index === selectedSlotIndex;
              const tempStr =
                typeof slot.t === "number" && Number.isFinite(slot.t)
                  ? `${Math.round(slot.t)}°C`
                  : "--°C";
              const windStr =
                typeof slot.ws === "number" && Number.isFinite(slot.ws)
                  ? `${slot.ws.toFixed(1)} km/j ${windCardinalEn(slot)}`
                  : "-- km/j";
              return (
                <button
                  key={slot.datetime ?? slot.local_datetime ?? index}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`wx-slot-row gcs-mono-num${active ? " is-selected" : ""}`}
                  onClick={() => onSelectSlot(index)}
                >
                  <span className="wx-slot-num">#{index + 1}</span>
                  <span className="wx-slot-time">
                    <strong>{fmtSlotClock(slot)}</strong>
                    <span className="wx-slot-day">({fmtSlotDay(slot)})</span>
                  </span>
                  <span className="wx-slot-desc" title={slot.weather_desc ?? "--"}>
                    {slot.weather_desc ?? "--"}
                  </span>
                  <span className="wx-slot-temp">{tempStr}</span>
                  <span className="wx-slot-wind">{windStr}</span>
                  <span className={`wx-slot-risk is-${level}`}>
                    {riskLabelFlight(level)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* C. Footer Metadata */}
      <footer className="wx-right-footer gcs-mono-num">
        <span>Sumber: BMKG</span>
        <span className="wx-foot-dot">&middot;</span>
        <span>Rilis {releaseStr === "-" ? "--" : releaseStr}</span>
        <span className="wx-foot-dot">&middot;</span>
        <span className="wx-foot-city">{cityName}</span>
      </footer>
    </aside>
  );
}
