import type { BmkgSlot } from "../../api/bmkg";
import {
  MAX_SAFE_WIND_KMH,
  humidityLevel,
  rainDisplayValue,
  rainLevel,
  riskLabelShort,
  thunderLabel,
  thunderLevel,
  windLevel,
} from "./weatherMetrics";

export interface FlightSafetyStripProps {
  slot: BmkgSlot | null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function FlightSafetyStrip({ slot }: FlightSafetyStripProps) {
  const wind = typeof slot?.ws === "number" && Number.isFinite(slot.ws) ? slot.ws : null;
  const hum = typeof slot?.hu === "number" && Number.isFinite(slot.hu) ? slot.hu : null;

  const hasSlot = Boolean(slot);
  const wRisk = windLevel(wind);
  const rRisk = rainLevel(slot);
  const tRisk = thunderLevel(slot);
  const hRisk = humidityLevel(hum);
  const rainVal = rainDisplayValue(slot);

  const windRatio = wind != null ? clamp((wind / MAX_SAFE_WIND_KMH) * 100, 0, 100) : 0;
  const windDisplayPct = wind != null && wind > 0 && windRatio < 3 ? 3 : Math.round(windRatio * 10) / 10;
  const windDanger = wind != null && wind >= 18;

  return (
    <section className="wx-safety-strip" aria-label="Status kelayakan terbang dan bebanan angin">
      {/* Row 1: 4 inline metrics separated by hairline vertical dividers */}
      <div className="wx-safety-row gcs-mono-num">
        <div className="wx-safety-item">
          <span className="wx-safety-k">ANGIN:</span>
          <strong className={wind == null ? "is-muted" : ""}>
            {wind != null ? `${wind.toFixed(1)} / ${MAX_SAFE_WIND_KMH} km/j` : `-- / ${MAX_SAFE_WIND_KMH} km/j`}
          </strong>
          <span className="wx-safety-sep">&middot;</span>
          <span className={`wx-safety-tag is-${wind == null ? "muted" : wRisk}`}>
            {wind == null ? "--" : riskLabelShort(wRisk)}
          </span>
        </div>

        <span className="wx-safety-div" aria-hidden="true" />

        <div className="wx-safety-item">
          <span className="wx-safety-k">HUJAN:</span>
          <strong className={!hasSlot ? "is-muted" : ""}>{rainVal}</strong>
          <span className="wx-safety-sep">&middot;</span>
          <span className={`wx-safety-tag is-${!hasSlot ? "muted" : rRisk}`}>
            {!hasSlot ? "--" : riskLabelShort(rRisk)}
          </span>
        </div>

        <span className="wx-safety-div" aria-hidden="true" />

        <div className="wx-safety-item">
          <span className="wx-safety-k">PETIR:</span>
          <strong className={!hasSlot ? "is-muted" : ""}>{thunderLabel(slot)}</strong>
          <span className="wx-safety-sep">&middot;</span>
          <span className={`wx-safety-tag is-${!hasSlot ? "muted" : tRisk}`}>
            {!hasSlot ? "--" : riskLabelShort(tRisk)}
          </span>
        </div>

        <span className="wx-safety-div" aria-hidden="true" />

        <div className="wx-safety-item">
          <span className="wx-safety-k">KELEMBAPAN:</span>
          <strong className={hum == null ? "is-muted" : ""}>
            {hum != null ? `${Math.round(hum)}%` : "--%"}
          </strong>
          <span className="wx-safety-sep">&middot;</span>
          <span className={`wx-safety-tag is-${hum == null ? "muted" : hRisk}`}>
            {hum == null ? "--" : riskLabelShort(hRisk)}
          </span>
        </div>
      </div>

      {/* Row 2: Wind Load full-width segmented bar */}
      <div className="wx-wind-load-row">
        <span className="wx-wind-load-label">Bebanan Angin:</span>
        <div
          className="wx-wind-load-track"
          role="progressbar"
          aria-label="Bebanan angin terhadap batas 25 km per jam"
          aria-valuemin={0}
          aria-valuemax={MAX_SAFE_WIND_KMH}
          aria-valuenow={wind != null ? Math.round(wind * 10) / 10 : 0}
        >
          <div
            className={`wx-wind-load-fill${windDanger ? " is-danger" : ""}`}
            style={{ width: `${windDisplayPct}%` }}
          />
        </div>
        <span className="wx-wind-load-val gcs-mono-num">
          {wind != null ? `${wind.toFixed(1)} / ${MAX_SAFE_WIND_KMH} km/j` : `-- / ${MAX_SAFE_WIND_KMH} km/j`}
        </span>
      </div>
    </section>
  );
}
