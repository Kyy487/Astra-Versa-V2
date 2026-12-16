import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { CommandSidebar } from "./CommandSidebar";
import { useDroneStore } from "../../store/droneStore";
import { useSettingsStore } from "../../store/settingsStore";
import type { ThrusterStopResponse } from "../../types";
import "../../styles/overview-dashboard.css";
import "./CommandShell.css";

type NavItem = { to: string; label: string; end?: boolean };

const BASE_W = 1366;
const BASE_H = 768;

function toneClass(ok: boolean | null): string {
  if (ok === null) return "is-muted";
  return ok ? "is-ok" : "is-bad";
}

export function CommandShell({
  contextTitle,
  contextSub = "Command center",
  navItems = [
    { to: "/dashboard", label: "Overview", end: true },
    { to: "/map", label: "Peta" },
  ],
  children,
  overlay,
  mainClassName = "",
}: {
  contextTitle: string;
  contextSub?: ReactNode;
  navItems?: NavItem[];
  children: ReactNode;
  overlay?: ReactNode;
  mainClassName?: string;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stopBusy, setStopBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const viewportRef = useRef<HTMLDivElement>(null);
  const status = useDroneStore((s) => s.status);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let raf = 0;
    let last = "";
    const update = () => {
      const desktop = window.matchMedia("(min-width: 1100px)").matches;
      const scale = desktop ? Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H) : 1;
      const ox = desktop ? Math.max(0, (window.innerWidth - BASE_W * scale) / 2) : 0;
      const oy = desktop ? Math.max(0, (window.innerHeight - BASE_H * scale) / 2) : 0;
      const next = `${scale}|${ox}|${oy}|${desktop ? 1 : 0}`;
      if (next === last) return;
      last = next;
      el.style.setProperty("--app-scale", String(scale));
      el.style.setProperty("--app-offset-x", `${ox}px`);
      el.style.setProperty("--app-offset-y", `${oy}px`);
      el.dataset.scaled = desktop ? "1" : "0";
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const gpsFix = status?.gps_fix ?? null;
  const gpsLabel = gpsFix !== null && gpsFix >= 3 ? "GPS 3D Fix" : "GPS --";
  const gpsOk = gpsFix !== null && gpsFix >= 3;
  const armed = status?.armed === true;
  const hasStatus = status != null;
  const ageSec = lastStatusAt > 0 ? Math.max(0, Math.floor((now - lastStatusAt) / 1000)) : null;
  const freshnessLabel =
    ageSec == null ? "Telemetri --" : ageSec <= 3 ? "Telemetri baru saja" : `Telemetri ${ageSec} dtk lalu`;
  const freshnessTone = ageSec == null ? "is-muted" : ageSec <= 5 ? "is-ok" : ageSec <= 15 ? "is-warn" : "is-bad";

  async function handleEmergencyStop() {
    if (stopBusy || !client || !backendOnline) return;
    setStopBusy(true);
    try {
      await send<ThrusterStopResponse>("thruster-stop");
    } catch {
      // Header action is global; detailed feedback is handled by page-level flows.
    } finally {
      setStopBusy(false);
    }
  }

  return (
    <div className="overview-screen" ref={viewportRef}>
      <div className="command-app">
        <div className="command-shell">
          <CommandSidebar open={sidebarOpen} onToggle={() => setSidebarOpen((open) => !open)} onClose={() => setSidebarOpen(false)} />
          <div className="command-content">
            <header className="command-header">
              <div className="command-context">
                <strong>{contextTitle}</strong>
                <span>{contextSub}</span>
              </div>
              <nav className="main-nav" aria-label="Navigasi utama">
                {navItems.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? "active" : undefined)}>
                    {item.label}
                  </NavLink>
                ))}
              </nav>
              <div className="command-telemetry-strip" aria-label="Telemetri langsung">
                <button
                  type="button"
                  className="command-theme-toggle"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
                  title={theme === "dark" ? "Mode terang" : "Mode gelap"}
                >
                  {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                </button>
                <span className={`command-pill ${toneClass(backendOnline)}`}>
                  <i aria-hidden="true" />
                  {backendOnline ? "Backend Online" : "Backend Offline"}
                </span>
                <span className={`command-pill ${toneClass(hasStatus ? status.connected : null)}`}>
                  <i aria-hidden="true" />
                  {status?.connected ? "Pixhawk Aktif" : "Pixhawk Offline"}
                </span>
                <span className={`command-pill ${freshnessTone}`}>
                  <i aria-hidden="true" />
                  {freshnessLabel}
                </span>
                <span className={`command-pill ${toneClass(hasStatus ? gpsOk : null)}`}>
                  <i aria-hidden="true" />
                  {gpsLabel}
                </span>
                <span className={`command-pill ${hasStatus ? (armed ? "is-warn" : "is-ok") : "is-muted"}`}>
                  <i aria-hidden="true" />
                  {armed ? "ARMED" : "DISARMED"}
                </span>
                <button
                  type="button"
                  className="command-emergency-stop"
                  onClick={() => void handleEmergencyStop()}
                  disabled={stopBusy || !client || !backendOnline}
                  title="Kirim perintah stop thruster darurat"
                >
                  {stopBusy ? "Menghentikan..." : "Stop Darurat"}
                </button>
              </div>
            </header>
            <main className={`command-main${mainClassName ? ` ${mainClassName}` : ""}`}>{children}</main>
          </div>
        </div>
        {overlay}
      </div>
    </div>
  );
}
