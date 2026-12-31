import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useDroneStore } from "../../store/droneStore";
import { useToast } from "../ui/Toast";
import type { ThrusterStopResponse } from "../../types";

export interface TopbarProps {
  contextTitle?: string;
  contextSub?: ReactNode;
  onMenuClick?: () => void;
  menuOpen?: boolean;
  onEmergencyStop?: () => void;
}

function DotMatrixMark() {
  const dots: { x: number; y: number; active: boolean }[] = [
    { x: 4, y: 4, active: true },
    { x: 20, y: 4, active: true },
    { x: 8, y: 8, active: true },
    { x: 16, y: 8, active: true },
    { x: 12, y: 12, active: true },
    { x: 8, y: 16, active: true },
    { x: 16, y: 16, active: true },
    { x: 4, y: 20, active: true },
    { x: 20, y: 20, active: true },
    { x: 12, y: 4, active: false },
    { x: 4, y: 12, active: false },
    { x: 20, y: 12, active: false },
    { x: 12, y: 20, active: false },
  ];

  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.x}
          cy={d.y}
          r={d.active ? 1.85 : 1.05}
          fill={d.active ? "#E61919" : "rgba(230, 25, 25, 0.28)"}
        />
      ))}
    </svg>
  );
}

type DotTone = "ok" | "warn" | "danger" | "muted";

export function Topbar({
  contextTitle = "Overview",
  contextSub,
  onMenuClick,
  menuOpen = false,
  onEmergencyStop,
}: TopbarProps) {
  const status = useDroneStore((s) => s.status);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const { push: toast } = useToast();

  const [stopBusy, setStopBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hasStatus = status != null;
  const pixhawkOnline = Boolean(status?.connected);
  const gpsFix = status?.gps_fix ?? null;
  const gpsLabel =
    gpsFix === null
      ? "--"
      : gpsFix >= 6
        ? "RTK FIX"
        : gpsFix === 5
          ? "RTK FLT"
          : gpsFix >= 3
            ? "3D FIX"
            : gpsFix === 2
              ? "2D FIX"
              : "NO FIX";
  const gpsTone: DotTone =
    gpsFix === null ? "danger" : gpsFix >= 3 ? "ok" : gpsFix === 2 ? "warn" : "danger";

  const ageSec = lastStatusAt > 0 ? Math.max(0, Math.floor((now - lastStatusAt) / 1000)) : null;
  const telLabel = ageSec === null ? "--" : ageSec <= 3 ? "LIVE" : `${ageSec}S`;
  const telTone: DotTone =
    ageSec === null ? "danger" : ageSec <= 5 ? "ok" : ageSec <= 15 ? "warn" : "danger";

  const armed = status?.armed === true;
  const armTone: DotTone = !hasStatus ? "muted" : armed ? "warn" : "muted";
  const armLabel = armed ? "ARMED" : "DISARMED";

  const subtitleText =
    typeof contextSub === "string" && contextSub.trim().length > 0
      ? contextSub
      : `SISTEM KONTROL UTAMA // ${contextTitle.toUpperCase()} · ITENAS BANDUNG`;

  async function handleEmergencyStop() {
    if (onEmergencyStop) {
      onEmergencyStop();
      return;
    }
    if (stopBusy) return;
    if (!client || !backendOnline) {
      toast("Backend/MQTT offline. Perintah stop darurat tidak terkirim, putuskan daya manual jika darurat.", "error");
      return;
    }
    setStopBusy(true);
    try {
      const res = await send<ThrusterStopResponse>("thruster-stop");
      toast(
        res.stopped ? "STOP DARURAT terkirim. Aktuator dihentikan." : "Thruster sudah dalam keadaan berhenti.",
        res.stopped ? "ok" : "info",
      );
    } catch (err) {
      toast(`Stop darurat gagal: ${err instanceof Error ? err.message : String(err)}`, "error");
    } finally {
      setStopBusy(false);
    }
  }

  return (
    <header className="gcs-topbar">
      <div className="gcs-topbar-left">
        {onMenuClick ? (
          <button
            type="button"
            className="gcs-menu-trigger"
            onClick={onMenuClick}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={menuOpen}
            aria-controls="gcs-sidebar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6 18 18M18 6 6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        ) : null}

        <Link to="/dashboard" className="gcs-brand-mark" aria-label="Astra Versa GCS Overview">
          <DotMatrixMark />
        </Link>

        <div className="gcs-brand-copy">
          <span className="gcs-brand-title">ASTRA VERSA GCS</span>
          <span className="gcs-brand-sub">{subtitleText}</span>
        </div>
      </div>

      <div className="gcs-topbar-center" role="status" aria-label="Status avionik real-time">
        <div className="gcs-avionics-strip">
          <span className="gcs-av-item">
            <i className={`gcs-dot is-${backendOnline ? "ok" : "danger"}`} aria-hidden="true" />
            <span>API:</span>
            <strong className={backendOnline ? "is-ok" : "is-off"}>{backendOnline ? "ONLINE" : "OFFLINE"}</strong>
          </span>
          <span className="gcs-av-item">
            <i className={`gcs-dot is-${pixhawkOnline ? "ok" : "danger"}`} aria-hidden="true" />
            <span>PIXHAWK:</span>
            <strong className={pixhawkOnline ? "is-ok" : "is-off"}>{pixhawkOnline ? "ONLINE" : "OFFLINE"}</strong>
          </span>
          <span className="gcs-av-item">
            <i className={`gcs-dot is-${telTone}`} aria-hidden="true" />
            <span>TEL:</span>
            <strong className="gcs-mono-num">{telLabel}</strong>
          </span>
          <span className="gcs-av-item">
            <i className={`gcs-dot is-${gpsTone}`} aria-hidden="true" />
            <span>GPS:</span>
            <strong className="gcs-mono-num">{gpsLabel}</strong>
          </span>
          <span className="gcs-av-item">
            <i className={`gcs-dot is-${armTone}`} aria-hidden="true" />
            <strong className={armed ? "is-warn" : undefined}>{armLabel}</strong>
          </span>
        </div>
      </div>

      <div className="gcs-topbar-right">
        <button
          type="button"
          className="gcs-estop-btn"
          onClick={() => void handleEmergencyStop()}
          disabled={stopBusy}
          title={backendOnline ? "Kirim perintah STOP DARURAT (thruster-stop)" : "Backend/MQTT offline"}
        >
          {stopBusy ? "[MENGHENTIKAN...]" : "[STOP DARURAT]"}
        </button>

        <div className="gcs-operator-pill" title="Sesi operator aktif">
          OP: JEK // ACTIVE
        </div>
      </div>
    </header>
  );
}
