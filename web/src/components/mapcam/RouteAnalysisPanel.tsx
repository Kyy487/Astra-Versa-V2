import { useMemo, useState } from "react";
import type { DropRecord } from "../../types";
import type { FlightPathPoint, FlightSummary } from "../../utils/flight";
import { fmtClock, fmtDuration, fmtNumber } from "../../utils/format";

export interface RouteAnalysisPanelProps {
  points: FlightPathPoint[];
  drops: DropRecord[];
  summary: FlightSummary;
  deckExpanded: boolean;
  onHide: () => void;
}

type AnalysisTab = "profile" | "route" | "drops";

function formatDistMeters(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return "--";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}

function fmtCoord5(lat: number | null | undefined, lon: number | null | undefined): string {
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return "--";
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

function fmtTimeMs(ms: number): string {
  return new Date(ms).toLocaleTimeString("id-ID", { hour12: false });
}

function AltitudeProfileChart({
  points,
  drops,
}: {
  points: FlightPathPoint[];
  drops: DropRecord[];
}) {
  const valid = useMemo(
    () => points.filter((p) => p.alt !== null && Number.isFinite(p.alt)),
    [points],
  );

  if (valid.length < 2) {
    return (
      <div className="mc-profile-empty">
        <span>Belum ada data profil ketinggian rute.</span>
        <small>Kurva ketinggian dan penanda waypoint akan tampil otomatis saat drone mengirim telemetri GPS.</small>
      </div>
    );
  }

  const w = 720;
  const h = 110;
  const pad = { l: 28, r: 16, t: 22, b: 14 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  const alts = valid.map((p) => p.alt as number);
  const minAlt = Math.min(0, ...alts);
  const maxAlt = Math.max(minAlt + 5, ...alts);
  const spanAlt = Math.max(1, maxAlt - minAlt);

  const xFor = (i: number) => pad.l + (i / (valid.length - 1)) * iw;
  const yFor = (alt: number) => pad.t + ih - ((alt - minAlt) / spanAlt) * ih;

  const lineCoords = valid.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.alt as number).toFixed(1)}`);
  const linePath = `M ${lineCoords.join(" L ")}`;
  const areaPath = `${linePath} L ${xFor(valid.length - 1).toFixed(1)},${(pad.t + ih).toFixed(1)} L ${xFor(0).toFixed(1)},${(pad.t + ih).toFixed(1)} Z`;

  // Map drop records to nearest points on profile as WP1, WP2, WP3...
  const wpMarkers = drops.slice(0, 6).map((d, idx) => {
    const dropMs = d.time > 1e12 ? d.time : d.time * 1000;
    let bestIdx = 0;
    let bestDiff = Infinity;
    valid.forEach((p, i) => {
      const diff = Math.abs(p.time - dropMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    });
    return {
      label: `WP${idx + 1}`,
      x: xFor(bestIdx),
      y: yFor(valid[bestIdx].alt as number),
    };
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mc-profile-svg" role="img" aria-label="Grafik profil ketinggian rute">
      <defs>
        <linearGradient id="mc-profile-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E61919" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E61919" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((t) => {
        const y = pad.t + ih * t;
        const val = maxAlt - t * spanAlt;
        return (
          <g key={t}>
            <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
            <text x={pad.l - 5} y={y + 3} textAnchor="end" fontSize="7.5" fill="#63636A" fontFamily="JetBrains Mono, monospace">
              {Math.round(val)}m
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#mc-profile-grad)" />
      <path d={linePath} fill="none" stroke="#E61919" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {wpMarkers.map((wp) => (
        <g key={wp.label}>
          <circle cx={wp.x} cy={wp.y} r="3.6" fill="#E61919" stroke="#F4F4F6" strokeWidth="1.2" />
          <text
            x={wp.x}
            y={wp.y - 8}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="#F4F4F6"
            fontFamily="JetBrains Mono, monospace"
          >
            {wp.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function RouteAnalysisPanel({
  points,
  drops,
  summary,
  deckExpanded,
  onHide,
}: RouteAnalysisPanelProps) {
  const [tab, setTab] = useState<AnalysisTab>("profile");

  const routeRows = useMemo(() => [...points].reverse().slice(0, 24), [points]);
  const dropRows = useMemo(() => [...drops].sort((a, b) => b.time - a.time).slice(0, 24), [drops]);

  return (
    <section
      className={`mc-hud-panel mc-analysis-drawer${deckExpanded ? " has-deck" : ""}`}
      aria-label="Analisis dan log rute"
    >
      <div className="mc-drawer-head">
        <h2>ANALISIS &amp; LOG RUTE</h2>
        <button
          type="button"
          className="mc-micro-btn"
          onClick={onHide}
          aria-label="Sembunyikan panel analisis"
        >
          &#8964; HIDE PANEL
        </button>
      </div>

      <div className="mc-drawer-bar">
        <div className="mc-drawer-tabs" role="tablist" aria-label="Tab analisis rute">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "profile"}
            className={`mc-drawer-tab${tab === "profile" ? " is-active" : ""}`}
            onClick={() => setTab("profile")}
          >
            Grafik Profil
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "route"}
            className={`mc-drawer-tab${tab === "route" ? " is-active" : ""}`}
            onClick={() => setTab("route")}
          >
            Tabel Rute
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "drops"}
            className={`mc-drawer-tab${tab === "drops" ? " is-active" : ""}`}
            onClick={() => setTab("drops")}
          >
            Titik Drop
          </button>
        </div>

        <div className="mc-drawer-meta gcs-mono-num">
          <span>DURASI: <strong>{summary.duration_s > 0 ? fmtDuration(summary.duration_s) : "--"}</strong></span>
          <span className="mc-meta-sep" aria-hidden="true">|</span>
          <span>JARAK: <strong>{points.length > 1 ? formatDistMeters(summary.distance_km) : "--"}</strong></span>
        </div>
      </div>

      <div className="mc-drawer-body">
        {tab === "profile" ? (
          <AltitudeProfileChart points={points} drops={drops} />
        ) : null}

        {tab === "route" ? (
          routeRows.length === 0 ? (
            <div className="mc-profile-empty">
              <span>Belum ada sampel rute tercatat.</span>
              <small>Koordinat misi akan masuk ke tabel secara otomatis saat GPS aktif.</small>
            </div>
          ) : (
            <div className="mc-table-scroll">
              <table className="mc-log-table">
                <thead>
                  <tr>
                    <th>WAKTU</th>
                    <th>KOORDINAT</th>
                    <th>ALTITUDE</th>
                    <th className="is-right">KECEPATAN</th>
                  </tr>
                </thead>
                <tbody>
                  {routeRows.map((p, idx) => (
                    <tr key={`${p.time}-${idx}`}>
                      <td className="gcs-mono-num">{fmtTimeMs(p.time)}</td>
                      <td className="gcs-mono-num">{fmtCoord5(p.lat, p.lon)}</td>
                      <td className="gcs-mono-num">{p.alt == null ? "--" : `${fmtNumber(p.alt, 1)} m`}</td>
                      <td className="is-right gcs-mono-num">{p.speed == null ? "--" : `${fmtNumber(p.speed, 1)} m/s`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}

        {tab === "drops" ? (
          dropRows.length === 0 ? (
            <div className="mc-profile-empty">
              <span>Belum ada riwayat titik drop benih.</span>
              <small>Tahan Space 1.5s untuk mengeksekusi penaburan benih saat backend online.</small>
            </div>
          ) : (
            <div className="mc-table-scroll">
              <table className="mc-log-table">
                <thead>
                  <tr>
                    <th>TIMESTAMP</th>
                    <th>KOORDINAT</th>
                    <th>THRUST</th>
                    <th>DURASI</th>
                    <th className="is-right">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {dropRows.map((d, idx) => (
                    <tr key={`${d.time}-${idx}`}>
                      <td className="gcs-mono-num">{fmtClock(d.time)}</td>
                      <td className="gcs-mono-num">{fmtCoord5(d.lat, d.lon)}</td>
                      <td className="gcs-mono-num">{Number.isFinite(d.thrust) ? `${Math.round(d.thrust)}%` : "--"}</td>
                      <td className="gcs-mono-num">{Number.isFinite(d.duration) ? `${d.duration.toFixed(1)}s` : "--"}</td>
                      <td className="is-right">
                        <span className="ov-status-badge is-ok">SUKSES</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </div>
    </section>
  );
}
