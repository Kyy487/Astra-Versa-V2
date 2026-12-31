import { useEffect, useMemo, useRef, useState } from "react";
import type { DropRecord } from "../../types";
import { dropBucketsByHour, summarizeDrops } from "../../utils/dropStats";
import { fmtClock } from "../../utils/format";

export type DropExportKind = "csv" | "json" | "pdf" | "excel";

export interface DropSequencerPanelProps {
  drops: DropRecord[];
  seedDropped: number | null;
  onExport: (kind: DropExportKind) => void;
}

function fmtCoord4(lat: number | null, lon: number | null): string {
  if (lat === null || lon === null || !Number.isFinite(lat) || !Number.isFinite(lon)) return "--";
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

function DropBarChart({ drops }: { drops: DropRecord[] }) {
  const buckets = useMemo(() => dropBucketsByHour(drops), [drops]);

  if (buckets.length === 0) {
    return (
      <div className="drp-empty-box">
        <span>Belum ada data sebaran benih.</span>
        <small>Grafik distribusi muncul otomatis setelah eksekusi drop.</small>
      </div>
    );
  }

  const max = Math.max(1, ...buckets.map((b) => b.value));
  const w = 360;
  const h = 112;
  const pad = { l: 24, r: 10, t: 10, b: 22 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const slotW = iw / buckets.length;
  const barW = Math.min(28, Math.max(8, slotW * 0.52));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="drp-bar-svg" role="img" aria-label="Grafik batang distribusi sebaran benih">
      {[0, 0.5, 1].map((t) => {
        const y = pad.t + ih * (1 - t);
        return (
          <g key={t}>
            <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <text x={pad.l - 5} y={y + 3} textAnchor="end" fontSize="7.5" fill="#63636A" fontFamily="JetBrains Mono, monospace">
              {Math.round(max * t)}
            </text>
          </g>
        );
      })}
      {buckets.map((b, i) => {
        const bh = Math.max(2, (b.value / max) * ih);
        const cx = pad.l + i * slotW + slotW / 2;
        const y = pad.t + ih - bh;
        return (
          <g key={`${b.label}-${i}`}>
            <rect x={cx - barW / 2} y={y} width={barW} height={bh} rx="3" fill="#E61919" />
            <text x={cx} y={h - 6} textAnchor="middle" fontSize="7.5" fill="#A1A1AA" fontFamily="JetBrains Mono, monospace">
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function DropSequencerPanel({
  drops,
  seedDropped,
  onExport,
}: DropSequencerPanelProps) {
  const [tab, setTab] = useState<"chart" | "table">("chart");
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [exportOpen]);

  const summary = useMemo(() => summarizeDrops(drops), [drops]);

  // Sequence sorted newest first with stable sequential index (DROP_01 = oldest)
  const timeline = useMemo(() => {
    const ordered = [...drops].sort((a, b) => a.time - b.time);
    return ordered
      .map((drop, idx) => ({
        code: `DROP_${String(idx + 1).padStart(2, "0")}`,
        drop,
      }))
      .reverse();
  }, [drops]);

  const totalButir = seedDropped ?? drops.length;

  // Honest computed metrics from real drops (dimmed units when empty)
  const hasCoverage = summary.located > 0;
  const coverageVal = hasCoverage ? ((summary.located * Math.PI * 36) / 10000).toFixed(2) : "--";
  const hasRate = summary.count > 0 && summary.total_duration_s > 0;
  const rateVal = hasRate ? (summary.count / (summary.total_duration_s / 60)).toFixed(1) : "--";
  const validText = String(summary.located);

  return (
    <article className="drp-panel drp-seq-panel" aria-label="Drop sequencer dan analitik real-time">
      <div className="drp-panel-head">
        <h2>DROP SEQUENCER &amp; REAL-TIME ANALYTICS</h2>
      </div>

      {/* Block 1 (~45%): DROP SEQUENCE STATUS */}
      <section className="drp-seq-block" aria-label="Urutan eksekusi drop">
        <div className="drp-sub-head">
          <h3>DROP SEQUENCE STATUS</h3>
          <span className="drp-micro-tag gcs-mono-num">{drops.length} LOG</span>
        </div>

        <div className="drp-timeline-scroll">
          {timeline.length === 0 ? (
            <div className="drp-empty-box">
              <span>Belum ada urutan drop terekam</span>
              <small>Riwayat urutan DROP_01, DROP_02 akan tampil real-time.</small>
            </div>
          ) : (
            <ol className="drp-timeline">
              {timeline.map((item) => (
                <li key={`${item.code}-${item.drop.time}`} className="drp-tl-item">
                  <span className="drp-tl-node" aria-hidden="true">
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                      <path d="M2.2 6.2 4.8 8.8 9.8 3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div className="drp-tl-main">
                    <strong className="gcs-mono-num">{item.code}</strong>
                    <span className="gcs-mono-num">
                      {fmtClock(item.drop.time)} · {Math.round(item.drop.thrust)}% · {item.drop.duration.toFixed(1)}s
                    </span>
                  </div>
                  <span className="drp-tl-badge gcs-mono-num">OK</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* Block 2 (~55%): DISTRIBUSI SEBARAN BENIH */}
      <section className="drp-dist-block" aria-label="Distribusi sebaran benih">
        <div className="drp-sub-head">
          <h3>DISTRIBUSI SEBARAN BENIH</h3>
        </div>

        <div className="drp-dist-bar">
          <span className="drp-total-label gcs-mono-num">
            Total: <strong>{totalButir} butir</strong>
          </span>

          <div className="drp-seg" role="tablist" aria-label="Mode tampilan sebaran">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "chart"}
              className={`drp-seg-btn${tab === "chart" ? " is-active" : ""}`}
              onClick={() => setTab("chart")}
            >
              Grafik
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "table"}
              className={`drp-seg-btn${tab === "table" ? " is-active" : ""}`}
              onClick={() => setTab("table")}
            >
              Tabel
            </button>
          </div>
        </div>

        <div className="drp-dist-body">
          {tab === "chart" ? (
            <DropBarChart drops={drops} />
          ) : timeline.length === 0 ? (
            <div className="drp-empty-box">
              <span>Belum ada riwayat tabel drop.</span>
            </div>
          ) : (
            <div className="drp-table-scroll">
              <table className="drp-mini-table">
                <thead>
                  <tr>
                    <th>WAKTU</th>
                    <th>KOORDINAT</th>
                    <th>DURASI</th>
                    <th className="is-right">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {timeline.map((item) => (
                    <tr key={`row-${item.code}-${item.drop.time}`}>
                      <td className="gcs-mono-num">{fmtClock(item.drop.time)}</td>
                      <td className="gcs-mono-num">{fmtCoord4(item.drop.lat, item.drop.lon)}</td>
                      <td className="gcs-mono-num">{item.drop.duration.toFixed(1)}s</td>
                      <td className="is-right">
                        <span className="ov-status-badge is-ok">SUKSES</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="drp-dist-foot">
          <div className="drp-foot-metrics">
            <div className="drp-foot-cell">
              <span className="ov-metric-k">CAKUPAN AREA</span>
              <strong className="gcs-mono-num">
                {coverageVal}
                <small className={!hasCoverage ? "is-dim" : undefined}> Ha</small>
              </strong>
            </div>
            <div className="drp-foot-cell">
              <span className="ov-metric-k">LAJU SEBARAN</span>
              <strong className="gcs-mono-num">
                {rateVal}
                <small className={!hasRate ? "is-dim" : undefined}> btr/mnt</small>
              </strong>
            </div>
            <div className="drp-foot-cell">
              <span className="ov-metric-k">TITIK VALID</span>
              <strong className="gcs-mono-num">{validText}</strong>
            </div>
          </div>

          <div className="drp-export-wrap" ref={exportRef}>
            <button
              type="button"
              className="drp-export-btn"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              disabled={drops.length === 0}
              onClick={() => setExportOpen((v) => !v)}
            >
              Ekspor &#9662;
            </button>
            {exportOpen ? (
              <div className="drp-export-menu" role="menu" aria-label="Ekspor riwayat drop">
                <button type="button" className="drp-export-item" role="menuitem" onClick={() => { setExportOpen(false); onExport("csv"); }}>
                  Ekspor CSV
                </button>
                <button type="button" className="drp-export-item" role="menuitem" onClick={() => { setExportOpen(false); onExport("json"); }}>
                  Ekspor JSON
                </button>
                <button type="button" className="drp-export-item" role="menuitem" onClick={() => { setExportOpen(false); onExport("pdf"); }}>
                  Ekspor PDF
                </button>
                <button type="button" className="drp-export-item" role="menuitem" onClick={() => { setExportOpen(false); onExport("excel"); }}>
                  Ekspor Excel
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </article>
  );
}
