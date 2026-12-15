import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Activity, AlertTriangle, Check, Clock, Zap } from "lucide-react";
import { CommandShell } from "../components/layout/CommandShell";
import { LineChart } from "../components/charts/LineChart";
import { useDroneStore } from "../store/droneStore";
import { fmtNumber } from "../utils/format";
import type { BatteryConfig } from "../types";
import "../styles/battery-page.css";

type SaveState = "local" | "synced" | "saving" | "error";
type CycleEntry = { id: number; no: number; at: number; cells: number; capacityMah: number; usedMah: number | null };

const CFG_KEY = "astra.battery.config.v1";
const CYCLES_KEY = "astra.battery.cycles.v1";
const DEFAULT_CFG = { capacity_mah: 5200, cells: 4, min_safe_percent: 25 };
const CAP_PRESETS = [3300, 5200, 10000];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
function readCfg(): typeof DEFAULT_CFG {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) return DEFAULT_CFG;
    const p = JSON.parse(raw) as Partial<typeof DEFAULT_CFG>;
    const cap = Number(p.capacity_mah);
    const cells = Number(p.cells);
    const safe = Number(p.min_safe_percent);
    return {
      capacity_mah: Number.isFinite(cap) && cap > 0 ? Math.round(cap) : DEFAULT_CFG.capacity_mah,
      cells: Number.isFinite(cells) ? Math.round(clamp(cells, 1, 14)) : DEFAULT_CFG.cells,
      min_safe_percent: Number.isFinite(safe) ? Math.round(clamp(safe, 0, 100)) : DEFAULT_CFG.min_safe_percent,
    };
  } catch {
    return DEFAULT_CFG;
  }
}
function writeCfg(v: typeof DEFAULT_CFG) {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(v)); } catch { /* ignore */ }
}
function readCycles(): CycleEntry[] {
  try {
    const raw = localStorage.getItem(CYCLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is CycleEntry => !!x && typeof x === "object" && typeof (x as CycleEntry).at === "number")
      .slice(0, 20);
  } catch {
    return [];
  }
}
function writeCycles(v: CycleEntry[]) {
  try { localStorage.setItem(CYCLES_KEY, JSON.stringify(v.slice(0, 20))); } catch { /* ignore */ }
}
function fmtClock(v: number): string {
  return new Date(v).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");
}

export function BatteryPage() {
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const status = useDroneStore((s) => s.status);
  const history = useDroneStore((s) => s.history);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);

  const battery = status?.battery;
  const armed = status?.armed ?? false;

  const [cfg, setCfg] = useState<typeof DEFAULT_CFG>(() => readCfg());
  const [capTouched, setCapTouched] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("local");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cycles, setCycles] = useState<CycleEntry[]>(() => readCycles());

  useEffect(() => {
    if (capTouched) return;
    const cap = battery?.capacity_mah;
    if (typeof cap === "number" && cap > 0) {
      setCfg((prev) => (prev.capacity_mah === Math.round(cap) ? prev : { ...prev, capacity_mah: Math.round(cap) }));
    }
  }, [battery?.capacity_mah, capTouched]);

  const remainingPct = typeof battery?.remaining_percent === "number" ? clamp(battery.remaining_percent, 0, 100) : null;
  const usedPct = remainingPct == null ? null : clamp(100 - remainingPct, 0, 100);
  const low = battery?.low === true;
  const hasBattery = !!battery;

  const capBadge: { cls: string; node: ReactNode } = !hasBattery
    ? { cls: "is-neutral", node: <>&bull; MENUNGGU DATA</> }
    : low
      ? { cls: "is-bad", node: <>&bull; RENDAH</> }
      : { cls: "is-ok", node: <>&bull; NORMAL</> };

  const canSave = !busy && !!client && backendOnline && !armed;
  const saveReason = !client || !backendOnline
    ? "Backend/MQTT offline"
    : armed
      ? "Drone masih Armed. Disarm sebelum ganti/simpan baterai."
      : busy
        ? "Menyimpan..."
        : null;

  function setCap(v: number) {
    setCapTouched(true);
    setCfg((p) => ({ ...p, capacity_mah: Math.max(1, Math.round(v || 0)) }));
    setSaveState("local");
  }
  function setCells(v: number) {
    setCfg((p) => ({ ...p, cells: Math.round(clamp(v || 1, 1, 14)) }));
    setSaveState("local");
  }
  function setSafe(v: number) {
    setCfg((p) => ({ ...p, min_safe_percent: Math.round(clamp(v || 0, 0, 100)) }));
    setSaveState("local");
  }

  function appendCycle() {
    const usedMah = typeof battery?.used_mah === "number" && Number.isFinite(battery.used_mah) ? Math.max(0, Math.round(battery.used_mah)) : 0;
    const entry: CycleEntry = {
      id: Date.now(),
      no: (cycles[0]?.no ?? cycles.length) + 1,
      at: Date.now(),
      cells: Math.round(clamp(cfg.cells, 1, 14)),
      capacityMah: Math.max(1, Math.round(cfg.capacity_mah)),
      usedMah,
    };
    const next = [entry, ...cycles].slice(0, 20);
    setCycles(next);
    writeCycles(next);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      capacity_mah: Math.max(1, Math.round(cfg.capacity_mah)),
      cells: Math.round(clamp(cfg.cells, 1, 14)),
      min_safe_percent: Math.round(clamp(cfg.min_safe_percent, 0, 100)),
    };
    setCfg(payload);
    writeCfg(payload);
    if (!client || !backendOnline || armed) { setSaveState("local"); setSaveMsg(saveReason || "Disimpan lokal."); return; }
    setBusy(true);
    setSaveState("saving");
    setSaveMsg(null);
    try {
      await send<BatteryConfig>("battery", payload);
      appendCycle();
      setSaveState("synced");
      setSaveMsg("Profil baterai tersimpan. Hitungan mAh terpakai di-reset.");
      setCapTouched(false);
    } catch (err) {
      setSaveState("error");
      setSaveMsg(err instanceof Error ? err.message : "Gagal menyimpan baterai.");
    } finally {
      setBusy(false);
    }
  }

  const vTotal = typeof status?.voltage === "number" ? status.voltage : null;
  const vPerCell = vTotal != null && vTotal > 0 && cfg.cells > 0 ? vTotal / cfg.cells : null;
  const currentA = typeof status?.current === "number" ? status.current : null;
  const avgA = typeof battery?.avg_current === "number" ? battery.avg_current : null;
  const estMin = typeof battery?.estimated_minutes_left === "number" ? battery.estimated_minutes_left : null;
  const powerW = vTotal != null && currentA != null ? Math.round(vTotal * currentA) : null;

  const labels = useMemo(() => history.map((s) => fmtClock(s.time)), [history]);
  const batSeries = useMemo(() => [{ label: "Baterai", color: "#d96557", values: history.map((s) => s.battery) }], [history]);
  const voltSeries = useMemo(() => [{ label: "Tegangan", color: "#2B7A9E", values: history.map((s) => s.voltage) }], [history]);
  const ampSeries = useMemo(() => [{ label: "Arus", color: "#E08A3A", values: history.map((s) => s.current) }], [history]);
  const latest = history.length > 0 ? history[history.length - 1] : null;
  const latestBat = typeof latest?.battery === "number" ? `${fmtNumber(latest.battery, 0)}%` : (remainingPct != null ? `${fmtNumber(remainingPct, 0)}%` : "--");
  const latestVolt = typeof latest?.voltage === "number" ? `${fmtNumber(latest.voltage, 2)} V` : (vTotal != null ? `${fmtNumber(vTotal, 2)} V` : "--");
  const latestAmp = typeof latest?.current === "number" ? `${fmtNumber(latest.current, 1)} A` : (currentA != null ? `${fmtNumber(currentA, 1)} A` : "--");

  const vCellState = vPerCell == null
    ? { cls: "neutral", text: "--", badge: "--" }
    : vPerCell > 4.35
      ? { cls: "warn", text: `${fmtNumber(vPerCell, 2)} V/sel`, badge: "Tinggi \u00B7 cek jumlah sel" }
      : vPerCell < 3.5
        ? { cls: "bad", text: `${fmtNumber(vPerCell, 2)} V/sel`, badge: "Rendah / kritis" }
        : { cls: "ok", text: `${fmtNumber(vPerCell, 2)} V/sel`, badge: "Normal" };
  const lowState = !hasBattery
    ? { cls: "neutral", text: "Menunggu data" }
    : low
      ? { cls: "bad", text: "Aktif (Daya Rendah)" }
      : { cls: "ok", text: "Tidak Aktif" };

  const safetyWarn = low || (vPerCell != null && (vPerCell < 3.5 || vPerCell > 4.35));
  const safetyBadge: { cls: string; node: ReactNode } = safetyWarn
    ? { cls: "is-warn", node: <>&bull; PERINGATAN</> }
    : { cls: "is-ok", node: <>&bull; AMAN</> };

  const consumedPctLabel = usedPct == null ? "--" : `${fmtNumber(usedPct, 0)}%`;
  const remainPctLabel = remainingPct == null ? "--" : `${fmtNumber(remainingPct, 0)}%`;
  const fillLevel = remainingPct == null ? 0 : remainingPct;
  const lowVisual = low || (remainingPct != null && remainingPct <= cfg.min_safe_percent);

  return (
    <CommandShell
      contextTitle="Baterai &amp; Daya"
      contextSub={<>Manajemen Siklus &amp; Telemetri Kelistrikan &middot; Profil &amp; Diagnosa Sel</>}
      mainClassName="command-main--battery"
    >
      <div className="battery-ops battery-ops-v2">

        <section className="battery-col battery-col-left" aria-label="Status kapasitas dan riwayat daya">
          <article className="battery-card">
            <div className="battery-card-head">
              <div className="battery-head-spacer" aria-hidden="true" />
              <h2>Status Kapasitas &amp; Daya Real-Time</h2>
              <span className={`battery-badge ${capBadge.cls}`}>{capBadge.node}</span>
            </div>

            <div className="battery-capacity-layout">
              <div className="battery-capacity-visual">
                <div className="battery-visual-top">
                  <div className={`battery-icon ${lowVisual ? "is-low" : "is-ok"} ${!hasBattery ? "is-empty" : ""}`} aria-label="Visualisasi baterai">
                    <div className="battery-icon-cap" />
                    <div className="battery-icon-body">
                      <div className="battery-icon-fill" style={{ height: `${fillLevel}%` }} />
                      <div className="battery-icon-critical" />
                      {lowVisual && hasBattery ? (
                        <div className="battery-icon-warn"><AlertTriangle size={18} /></div>
                      ) : null}
                    </div>
                  </div>
                  <div className="battery-visual-readout">
                    <div className="battery-big-pct">{remainingPct == null ? "--" : <>{fmtNumber(remainingPct, 0)}%</>}</div>
                    <div className="battery-big-label">TERSISA</div>
                    <div className="battery-big-cap">{battery ? `${fmtNumber(battery.capacity_mah, 0)} mAh` : `${fmtNumber(cfg.capacity_mah, 0)} mAh`}</div>
                  </div>
                </div>

                <div className="battery-consumption">
                  <div className="battery-consumption-head">
                    <span>Konsumsi Siklus</span>
                    <strong>{usedPct == null ? "-- terpakai - -- tersisa" : `${consumedPctLabel} terpakai - ${remainPctLabel} tersisa`}</strong>
                  </div>
                  <div className={`battery-consumption-bar ${lowVisual ? "is-low" : ""}`} aria-hidden="true">
                    <i style={{ width: `${usedPct ?? 0}%` }} />
                  </div>
                </div>

                <div className="battery-mini-stats">
                  <div className="battery-mini-stat"><span>KAPASITAS</span><strong>{battery ? `${fmtNumber(battery.capacity_mah, 0)} mAh` : "--"}</strong></div>
                  <div className="battery-mini-stat"><span>TERPAKAI</span><strong>{battery ? `${fmtNumber(battery.used_mah, 0)} mAh` : "--"}</strong></div>
                  <div className="battery-mini-stat"><span>SISA DAYA</span><strong className={lowVisual ? "is-warn" : "is-sage"}>{battery ? `${fmtNumber(battery.remaining_mah, 0)} mAh` : "--"}</strong></div>
                </div>
              </div>

              <div className="battery-telemetry-side">
                <div className="battery-metric-grid">
                  <div className="battery-metric">
                    <div className="battery-metric-top"><span className="battery-metric-label">TEGANGAN TOTAL</span><span className="battery-metric-icon"><Zap size={14} /></span></div>
                    <strong className="battery-metric-value">{vTotal == null ? "--" : <>{fmtNumber(vTotal, 2)} <small>V</small></>}</strong>
                    <span className="battery-metric-sub">{vPerCell == null ? "-- V per sel" : `${fmtNumber(vPerCell, 2)} V per sel`}</span>
                  </div>
                  <div className="battery-metric">
                    <div className="battery-metric-top"><span className="battery-metric-label">ARUS SAAT INI</span><span className="battery-metric-icon"><Activity size={14} /></span></div>
                    <strong className="battery-metric-value">{currentA == null ? "--" : <>{fmtNumber(currentA, 2)} <small>A</small></>}</strong>
                    <span className="battery-metric-sub">Beban real-time</span>
                  </div>
                  <div className="battery-metric">
                    <div className="battery-metric-top"><span className="battery-metric-label">DAYA AKTIF</span><span className="battery-metric-icon"><Zap size={14} /></span></div>
                    <strong className="battery-metric-value">{powerW == null ? "--" : <>{fmtNumber(powerW, 0)} <small>W</small></>}</strong>
                    <span className="battery-metric-sub">Arus rata-rata {avgA == null ? "--" : `${fmtNumber(avgA, 2)} A`}</span>
                  </div>
                  <div className="battery-metric">
                    <div className="battery-metric-top"><span className="battery-metric-label">ESTIMASI SISA WAKTU</span><span className="battery-metric-icon"><Clock size={14} /></span></div>
                    <strong className="battery-metric-value">{estMin == null ? "--" : <>{fmtNumber(estMin, 0)} <small>mnt</small></>}</strong>
                    <span className="battery-metric-sub">{`Hingga batas ${cfg.min_safe_percent}%`}</span>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="battery-card battery-card-history">
            <div className="battery-card-head">
              <div className="battery-head-spacer" aria-hidden="true" />
              <h2>Riwayat Daya Historis</h2>
              <span className={`battery-badge ${history.length > 0 ? "is-ok" : "is-neutral"}`}>&bull; {history.length} SAMPEL</span>
            </div>

            <div className="battery-charts">
              <div className="battery-chart-block">
                <div className="battery-chart-meta"><span className="battery-chart-name"><i style={{ background: "#d96557" }} />Baterai (%)</span><strong>{latestBat}</strong></div>
                <div className="battery-chart-wrap"><LineChart series={batSeries} labels={labels} height="100%" format={(v) => `${v.toFixed(0)}%`} fill showYLabels={false} /></div>
              </div>
              <div className="battery-chart-block">
                <div className="battery-chart-meta"><span className="battery-chart-name"><i style={{ background: "#2B7A9E" }} />Tegangan (V)</span><strong>{latestVolt}</strong></div>
                <div className="battery-chart-wrap"><LineChart series={voltSeries} labels={labels} height="100%" format={(v) => `${v.toFixed(2)} V`} fill showYLabels={false} /></div>
              </div>
              <div className="battery-chart-block">
                <div className="battery-chart-meta"><span className="battery-chart-name"><i style={{ background: "#E08A3A" }} />Arus (A)</span><strong>{latestAmp}</strong></div>
                <div className="battery-chart-wrap"><LineChart series={ampSeries} labels={labels} height="100%" format={(v) => `${v.toFixed(1)} A`} fill showYLabels={false} /></div>
              </div>
            </div>
          </article>
        </section>

        <section className="battery-col battery-col-right" aria-label="Keamanan, konfigurasi, dan prosedur">
          <article className="battery-card">
            <div className="battery-card-head">
              <div className="battery-head-spacer" aria-hidden="true" />
              <h2>Keamanan &amp; Konfigurasi Baterai</h2>
              <span className={`battery-badge ${safetyBadge.cls}`}>{safetyBadge.node}</span>
            </div>

            <div className="battery-config-sections">
              <div className="battery-subsection">
                <p className="battery-subtitle">Status Keamanan Daya</p>
                <div className="battery-safety">
                  <div className="battery-safety-row">
                    <span className="battery-safety-label">Tegangan Sel</span>
                    <div className="battery-safety-right">
                      <strong className={`battery-safety-val ${vCellState.cls}`}>{vCellState.text}</strong>
                      <span className={`battery-pill ${vCellState.cls}`}>{vCellState.badge}</span>
                    </div>
                  </div>
                  <div className="battery-safety-row">
                    <span className="battery-safety-label">Peringatan Low Battery</span>
                    <div className="battery-safety-right">
                      <span className={`battery-pill ${lowState.cls}`}>{lowState.text}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="battery-subsection">
                <p className="battery-subtitle">Konfigurasi &amp; Ganti Baterai</p>
                <form className="battery-form" onSubmit={submit}>
                  <div className="battery-field">
                    <label className="battery-label" htmlFor="bat-cap">Kapasitas Baterai (mAh)</label>
                    <div className="battery-cap-row">
                      <input id="bat-cap" className="battery-input" type="number" min={1} step={1} inputMode="numeric" value={cfg.capacity_mah}
                        onChange={(e) => setCap(Number(e.target.value))} />
                      <div className="battery-presets">
                        {CAP_PRESETS.map((p) => (
                          <button key={p} type="button" className={`battery-chip ${cfg.capacity_mah === p ? "active" : ""}`} onClick={() => setCap(p)}>{p}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="battery-form-grid">
                    <div className="battery-field">
                      <label className="battery-label" htmlFor="bat-cells">Jumlah Sel (S)</label>
                      <div className="battery-stepper">
                        <button type="button" className="battery-step-btn" aria-label="Kurangi sel" onClick={() => setCells(cfg.cells - 1)}>-</button>
                        <input id="bat-cells" className="battery-input battery-input-step" type="number" min={1} max={14} step={1} value={cfg.cells} onChange={(e) => setCells(Number(e.target.value))} />
                        <button type="button" className="battery-step-btn" aria-label="Tambah sel" onClick={() => setCells(cfg.cells + 1)}>+</button>
                      </div>
                    </div>
                    <div className="battery-field">
                      <label className="battery-label" htmlFor="bat-safe">Batas Aman (%)</label>
                      <div className="battery-stepper">
                        <button type="button" className="battery-step-btn" aria-label="Kurangi batas aman" onClick={() => setSafe(cfg.min_safe_percent - 1)}>-</button>
                        <input id="bat-safe" className="battery-input battery-input-step" type="number" min={0} max={100} step={1} value={cfg.min_safe_percent} onChange={(e) => setSafe(Number(e.target.value))} />
                        <button type="button" className="battery-step-btn" aria-label="Tambah batas aman" onClick={() => setSafe(cfg.min_safe_percent + 1)}>+</button>
                      </div>
                    </div>
                  </div>

                  <p className="battery-hint">Menyimpan profil baru akan me-reset mAh terpakai ke 0.</p>
                  {saveMsg ? <p className={`battery-hint ${saveState === "error" ? "is-error" : saveState === "synced" ? "is-ok" : ""}`}>{saveMsg}</p> : null}
                  <button type="submit" className="battery-btn-primary" disabled={!canSave}>
                    <Check size={15} />
                    <span>{busy ? "MENYIMPAN..." : "Simpan & Reset Siklus"}</span>
                  </button>
                  {saveReason && !busy ? <p className="battery-hint is-warn">{saveReason}</p> : null}
                </form>
              </div>
            </div>
          </article>

          <article className="battery-card battery-card-cycles">
            <div className="battery-card-head">
              <div className="battery-head-spacer" aria-hidden="true" />
              <h2>Riwayat Siklus Baterai</h2>
              <span className="battery-badge is-neutral">&bull; {cycles.length > 0 ? `${cycles.length} SIKLUS` : "LOKAL"}</span>
            </div>

            {cycles.length > 0 ? (
              <ul className="battery-cycle-list">
                {cycles.slice(0, 3).map((c) => (
                  <li key={c.id} className="battery-cycle-row">
                    <span className="battery-cycle-no">#{c.no}</span>
                    <span className="battery-cycle-time">{fmtClock(c.at)}</span>
                    <span className="battery-cycle-profile">{c.cells}S {c.capacityMah} mAh</span>
                    <span className="battery-cycle-used">Terpakai {c.usedMah == null ? "-- mAh" : `${fmtNumber(c.usedMah, 0)} mAh`}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="battery-cycle-empty">Belum ada riwayat reset siklus. Tekan Simpan &amp; Reset Siklus saat ganti baterai.</div>
            )}
          </article>
        </section>

      </div>
    </CommandShell>
  );
}
