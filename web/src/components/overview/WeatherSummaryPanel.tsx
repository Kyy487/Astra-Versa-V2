import { Link } from "react-router-dom";
import type { WeatherState } from "../../hooks/useWeather";
import { assessSlot, compassFromDeg, pickCurrentSlot } from "../../utils/weather";
import { WindCompassMini } from "../shared/WindCompassMini";

export interface WeatherSummaryPanelProps {
  weather: WeatherState;
  hasDroneGps: boolean;
}

export function WeatherSummaryPanel({ weather, hasDroneGps }: WeatherSummaryPanelProps) {
  const slot = pickCurrentSlot(weather.slots);
  const risk = assessSlot(slot);

  const city = (weather.location?.kotkab || "BANDUNG")
    .replace(/^KOTA\s+/i, "")
    .replace(/^KAB\.\s*/i, "")
    .toUpperCase();

  const tempText = slot?.t != null && Number.isFinite(slot.t) ? `${Math.round(slot.t)}°C` : "--°C";
  const descText =
    slot?.weather_desc ??
    (weather.status === "loading"
      ? "Memuat BMKG..."
      : weather.status === "error"
        ? "Gagal memuat BMKG"
        : "Menunggu data");

  const windSpeed = slot?.ws != null && Number.isFinite(slot.ws) ? `${slot.ws.toFixed(1)} km/jam` : "--";
  const windCardinal = slot?.wd ?? compassFromDeg(slot?.wd_deg) ?? "";
  const windDeg = slot?.wd_deg != null && Number.isFinite(slot.wd_deg) ? slot.wd_deg : null;

  const humidityText = slot?.hu != null && Number.isFinite(slot.hu) ? `${Math.round(slot.hu)}%` : "--";
  const cloudText = slot?.tcc != null && Number.isFinite(slot.tcc) ? `${Math.round(slot.tcc)}%` : "--";

  const decision = !slot
    ? { label: weather.status === "error" ? "DATA TIDAK TERSEDIA" : "MENUNGGU BMKG", cls: "is-muted" }
    : risk.level === "ok"
      ? { label: "AMAN UNTUK TERBANG", cls: "is-safe" }
      : risk.level === "warn"
        ? { label: "WASPADA TERBANG", cls: "is-warn" }
        : { label: "TIDAK AMAN TERBANG", cls: "is-bad" };

  const statusPill =
    weather.status === "loading"
      ? { label: "BMKG: Memuat...", cls: "is-muted" }
      : weather.status === "error"
        ? { label: "BMKG: Gagal Muat", cls: "is-bad" }
        : hasDroneGps || weather.source === "gps"
          ? { label: "GPS Drone · Live", cls: "is-live" }
          : { label: "Lokasi: Default ITENAS", cls: "is-default" };

  return (
    <article className="ov-panel ov-weather-panel" aria-label="Ringkasan cuaca lokasi BMKG">
      <div className="ov-panel-head">
        <h2>CUACA LOKASI // BMKG {city}</h2>
        <Link to="/weather" className="ov-panel-link">
          DETAIL
        </Link>
      </div>

      <div className="ov-weather-top">
        <div className="ov-weather-temp-col">
          <strong className="ov-weather-temp gcs-mono-num">{tempText}</strong>
          <span className="ov-weather-desc">{descText}</span>
        </div>

        <div className="ov-weather-wind-col">
          <div className="ov-weather-wind-copy">
            <span className="ov-metric-k">WIND</span>
            <strong className="gcs-mono-num">
              {windSpeed}
              {windCardinal ? ` ${windCardinal}` : ""}
            </strong>
          </div>

          <WindCompassMini windDeg={windDeg} size={46} />
        </div>
      </div>

      <div className="ov-weather-mid gcs-mono-num">
        <span>Kelembapan: <strong>{humidityText}</strong></span>
        <span className="ov-weather-sep" aria-hidden="true">|</span>
        <span>Tutupan Awan: <strong>{cloudText}</strong></span>
      </div>

      <div className="ov-weather-foot">
        <span className={`ov-weather-decision ${decision.cls}`}>
          <i aria-hidden="true" />
          {decision.label}
        </span>

        <button
          type="button"
          className={`ov-weather-status ${statusPill.cls}`}
          onClick={weather.reload}
          title="Muat ulang prakiraan BMKG"
        >
          {statusPill.label}
        </button>
      </div>
    </article>
  );
}
