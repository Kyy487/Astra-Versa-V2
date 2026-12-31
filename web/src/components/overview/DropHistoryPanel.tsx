import { Link } from "react-router-dom";
import type { DropRecord } from "../../types";

const WIB_MS = 7 * 60 * 60 * 1000;

function fmtShortStamp(tsSeconds: number): string {
  const ms = tsSeconds > 1e12 ? tsSeconds : tsSeconds * 1000;
  const d = new Date(ms + WIB_MS);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

function fmtShortCoord(lat: number | null, lon: number | null): string {
  if (lat === null || lon === null) return "--";
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

export interface DropHistoryPanelProps {
  drops: DropRecord[];
}

export function DropHistoryPanel({ drops }: DropHistoryPanelProps) {
  const latest = [...drops].sort((a, b) => b.time - a.time).slice(0, 4);

  return (
    <article className="ov-panel ov-history-panel" aria-label="Riwayat drop terakhir">
      <div className="ov-panel-head">
        <h2>RIWAYAT DROP TERAKHIR</h2>
        <Link to="/drop" className="ov-panel-link">
          SEMUA
        </Link>
      </div>

      {latest.length === 0 ? (
        <div className="ov-history-empty">
          <p>Belum ada riwayat drop pada sesi ini.</p>
          <span>Tahan tombol Drop Benih 1.5s saat backend online.</span>
        </div>
      ) : (
        <div className="ov-history-table-wrap">
          <table className="ov-history-table">
            <thead>
              <tr>
                <th>TIMESTAMP</th>
                <th>KOORDINAT</th>
                <th>DURASI</th>
                <th className="is-right">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((drop, index) => (
                <tr key={`${drop.time}-${index}`}>
                  <td className="gcs-mono-num">{fmtShortStamp(drop.time)}</td>
                  <td className="gcs-mono-num" title={drop.lat !== null && drop.lon !== null ? `${drop.lat.toFixed(6)}, ${drop.lon.toFixed(6)}` : "Tanpa GPS"}>
                    {fmtShortCoord(drop.lat, drop.lon)}
                  </td>
                  <td className="gcs-mono-num">
                    {Number.isFinite(drop.duration) ? `${drop.duration.toFixed(1)}s` : "--"}
                  </td>
                  <td className="is-right">
                    <span className="ov-status-badge is-ok">SUKSES</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}
