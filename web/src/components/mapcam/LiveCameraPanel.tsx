import { useEffect, useRef, useState } from "react";
import type { DroneStatus } from "../../types";

export interface LiveCameraPanelProps {
  apiUrl: string;
  status: DroneStatus | null;
  onHide: () => void;
  onNotify: (message: string, variant?: "ok" | "error" | "info") => void;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function LiveCameraPanel({
  apiUrl,
  status,
  onHide,
  onNotify,
}: LiveCameraPanelProps) {
  const [streamEnabled, setStreamEnabled] = useState(false);
  const [streamKey, setStreamKey] = useState(() => Date.now());
  const [streamStatus, setStreamStatus] = useState<"idle" | "loading" | "live" | "error">("idle");
  const [expanded, setExpanded] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const streamSrc = `${apiUrl.replace(/\/$/, "")}/video?t=${streamKey}`;

  function enableStream() {
    setStreamKey(Date.now());
    setStreamStatus("loading");
    setStreamEnabled(true);
  }

  function disableStream() {
    setStreamEnabled(false);
    setStreamStatus("idle");
  }

  function handleSnapshot() {
    const img = imgRef.current;
    if (!img || !streamEnabled || streamStatus !== "live") return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width || 1280;
      canvas.height = img.naturalHeight || img.height || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = data;
      a.download = `astra-versa-cam-${Date.now()}.png`;
      a.click();
      onNotify("Snapshot kamera tersimpan.", "ok");
    } catch {
      onNotify("Snapshot gagal (stream terblokir CORS / tainted canvas).", "error");
    }
  }

  function toggleFullscreen() {
    const el = viewportRef.current;
    if (!expanded && el?.requestFullscreen) {
      void el.requestFullscreen().catch(() => setExpanded(true));
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
      return;
    }
    setExpanded((v) => !v);
  }

  // Avionics HUD telemetry values
  const headingRaw = status?.nav?.heading_deg ?? status?.yaw ?? null;
  const heading = headingRaw !== null && Number.isFinite(headingRaw) ? normalizeDeg(headingRaw) : 0;
  const pitch = status?.pitch ?? 0;
  const roll = status?.roll ?? 0;
  const speedMps = status?.speed ?? null;
  const speedKmh = speedMps !== null && Number.isFinite(speedMps) ? speedMps * 3.6 : null;
  const altM = status?.alt ?? null;
  const lat = status?.lat ?? null;
  const lon = status?.lon ?? null;
  const hasGps = lat !== null && lon !== null && Number.isFinite(lat) && Number.isFinite(lon);
  const currentWp = status?.mission?.current_wp ?? null;

  // Build valid 0..359 compass ticks for HUD top tape (-45° .. +45°)
  const startTick = Math.floor((heading - 45) / 5) * 5;
  const endTick = Math.ceil((heading + 45) / 5) * 5;
  const hudTicks: { deg: number; x: number; major: boolean; label: string | null }[] = [];
  for (let d = startTick; d <= endTick; d += 5) {
    const delta = d - heading;
    const x = 180 + (delta / 90) * 140;
    if (x < 105 || x > 255) continue;
    const norm = normalizeDeg(d);
    const major = norm % 15 === 0;
    hudTicks.push({
      deg: d,
      x,
      major,
      label: major ? String(norm).padStart(3, "0") : null,
    });
  }

  const pitchShift = clamp(pitch, -25, 25) * 1.4;
  const rollRot = clamp(roll, -45, 45);

  const subLabel =
    streamEnabled && streamStatus === "live"
      ? "MJPEG / LIVE"
      : streamEnabled && streamStatus === "loading"
        ? "MJPEG / CONNECTING"
        : streamEnabled && streamStatus === "error"
          ? "MJPEG / OFFLINE"
          : "MJPEG / STANDBY";

  const dotClass =
    streamEnabled && streamStatus === "live"
      ? "is-live"
      : streamEnabled && streamStatus === "loading"
        ? "is-warn"
        : "is-off";

  const isLive = streamEnabled && streamStatus === "live";

  return (
    <section
      className={`mc-hud-panel mc-camera-panel${expanded ? " is-expanded" : ""}`}
      aria-label="Live kamera UAV"
    >
      <div className="mc-cam-head">
        <div className="mc-cam-title-wrap">
          <div className="mc-cam-title-row">
            <i className={`mc-cam-dot ${dotClass}`} aria-hidden="true" />
            <h2>LIVE KAMERA UAV</h2>
          </div>
          <span className="mc-cam-sub gcs-mono-num">{subLabel}</span>
        </div>

        <div className="mc-cam-controls">
          <button
            type="button"
            className={`mc-micro-btn${streamEnabled ? " is-on" : ""}`}
            onClick={streamEnabled ? disableStream : enableStream}
            title={streamEnabled ? "Matikan stream kamera" : "Nyalakan stream kamera"}
          >
            {streamEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            className="mc-micro-btn"
            onClick={handleSnapshot}
            disabled={!streamEnabled || streamStatus !== "live"}
            title="Tangkap frame kamera ke PNG"
          >
            Snapshot
          </button>
          <button
            type="button"
            className="mc-micro-btn"
            onClick={onHide}
            title="Sembunyikan panel kamera"
          >
            &minus; HIDE
          </button>
          <button
            type="button"
            className="mc-micro-btn mc-micro-icon-btn"
            onClick={toggleFullscreen}
            title={expanded ? "Keluar layar penuh" : "Tampilkan kamera layar penuh"}
            aria-label={expanded ? "Keluar layar penuh" : "Layar penuh kamera"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {expanded ? (
                <>
                  <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                  <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                </>
              ) : (
                <>
                  <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                  <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      <div className="mc-cam-stage" ref={viewportRef}>
        {/* Bottom layer: MJPEG Stream OR Clean Dark Viewfinder */}
        {streamEnabled && streamStatus !== "error" ? (
          <img
            ref={imgRef}
            src={streamSrc}
            alt="Live kamera UAV"
            className="mc-cam-stream"
            onLoad={() => setStreamStatus("live")}
            onError={() => setStreamStatus("error")}
          />
        ) : null}

        {!isLive ? (
          <div className="mc-cam-viewfinder">
            <div className="mc-cam-vf-card">
              <div className="mc-cam-vf-copy">
                <strong className="mc-cam-vf-title gcs-mono-num">
                  {streamStatus === "loading" ? "MENGHUBUNGKAN STREAM" : "SINYAL KAMERA OFFLINE"}
                </strong>
                <span className="mc-cam-vf-sub">
                  {streamStatus === "loading" ? "Memuat feed /video..." : "Menunggu stream UAV..."}
                </span>
              </div>
              <button
                type="button"
                className="mc-cam-vf-btn"
                onClick={enableStream}
              >
                {streamStatus === "error" ? "Coba Hubungkan Ulang" : "Nyalakan Stream"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Top layer: Sharp Avionics HUD SVG Overlay (dimmed when offline so center stays clean) */}
        <svg
          className={`mc-cam-hud-svg${!isLive ? " is-standby" : ""}`}
          viewBox="0 0 360 202"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Corner viewfinder brackets */}
          <path d="M10 22 V10 H22 M338 10 H350 V22 M10 180 V192 H22 M338 192 H350 V180" fill="none" stroke="rgba(244,244,246,0.28)" strokeWidth="1" />

          {/* Top Compass Heading Tape (0-359 valid) */}
          <g>
            <line x1="108" y1="22" x2="252" y2="22" stroke="rgba(244,244,246,0.35)" strokeWidth="0.8" />
            <polygon points="180,23 176.5,28 183.5,28" fill="#E61919" />
            {hudTicks.map((t) => (
              <g key={t.deg}>
                <line
                  x1={t.x}
                  y1={t.major ? 16 : 18.5}
                  x2={t.x}
                  y2={22}
                  stroke={t.major ? "rgba(244,244,246,0.8)" : "rgba(244,244,246,0.35)"}
                  strokeWidth="0.8"
                />
                {t.label ? (
                  <text
                    x={t.x}
                    y={13}
                    textAnchor="middle"
                    fontSize="7"
                    fill="rgba(244,244,246,0.85)"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {t.label}
                  </text>
                ) : null}
              </g>
            ))}
          </g>

          {/* Left Speed Ladder + Readout (km/h & m/s) */}
          <g>
            <line x1="68" y1="46" x2="68" y2="148" stroke="rgba(244,244,246,0.38)" strokeWidth="0.9" />
            {[54, 72, 90, 108, 126, 142].map((y, idx) => (
              <line key={y} x1={idx % 2 === 0 ? 61 : 64} y1={y} x2="68" y2={y} stroke="rgba(244,244,246,0.55)" strokeWidth="0.8" />
            ))}
            <rect x="10" y="84" width="53" height="26" rx="3" fill="rgba(5,5,5,0.78)" stroke="rgba(244,244,246,0.32)" strokeWidth="0.8" />
            <text x="58" y="95" textAnchor="end" fontSize="8.5" fontWeight="700" fill="#F4F4F6" fontFamily="JetBrains Mono, monospace">
              {speedKmh === null ? "--" : speedKmh.toFixed(1)} km/h
            </text>
            <text x="58" y="105" textAnchor="end" fontSize="7" fill="#A1A1AA" fontFamily="JetBrains Mono, monospace">
              {speedMps === null ? "--" : speedMps.toFixed(1)} m/s
            </text>
          </g>

          {/* Center Dynamic Pitch Ladder & Reticle (only shown when live to avoid offline overlap) */}
          {isLive ? (
            <>
              <defs>
                <clipPath id="mc-hud-pitch-clip">
                  <rect x="108" y="42" width="144" height="114" />
                </clipPath>
              </defs>
              <g clipPath="url(#mc-hud-pitch-clip)">
                <g style={{ transform: `rotate(${-rollRot}deg) translateY(${pitchShift}px)`, transformOrigin: "180px 98px", transition: "transform 140ms ease-out" }}>
                  {[-20, -10, 10, 20].map((deg) => {
                    const y = 98 - deg * 1.6;
                    return (
                      <g key={deg}>
                        <line x1="146" y1={y} x2="168" y2={y} stroke="rgba(244,244,246,0.52)" strokeWidth="0.85" strokeDasharray={deg < 0 ? "3 2" : undefined} />
                        <line x1="192" y1={y} x2="214" y2={y} stroke="rgba(244,244,246,0.52)" strokeWidth="0.85" strokeDasharray={deg < 0 ? "3 2" : undefined} />
                        <text x="141" y={y + 2.5} textAnchor="end" fontSize="6.5" fill="rgba(244,244,246,0.68)" fontFamily="JetBrains Mono, monospace">{deg}</text>
                        <text x="219" y={y + 2.5} textAnchor="start" fontSize="6.5" fill="rgba(244,244,246,0.68)" fontFamily="JetBrains Mono, monospace">{deg}</text>
                      </g>
                    );
                  })}
                  {/* Artificial Horizon Line */}
                  <line x1="126" y1="98" x2="164" y2="98" stroke="rgba(244,244,246,0.72)" strokeWidth="1" />
                  <line x1="196" y1="98" x2="234" y2="98" stroke="rgba(244,244,246,0.72)" strokeWidth="1" />
                </g>
              </g>

              {/* Fixed Center Crosshair */}
              <g>
                <line x1="173" y1="98" x2="187" y2="98" stroke="#F4F4F6" strokeWidth="1.2" />
                <line x1="180" y1="91" x2="180" y2="105" stroke="#F4F4F6" strokeWidth="1.2" />
                <circle cx="180" cy="98" r="1.8" fill="#E61919" />
              </g>
            </>
          ) : null}

          {/* Right Altitude Ladder + Readout (m) */}
          <g>
            <line x1="292" y1="46" x2="292" y2="148" stroke="rgba(244,244,246,0.38)" strokeWidth="0.9" />
            {[54, 72, 90, 108, 126, 142].map((y, idx) => (
              <line key={y} x1="292" y1={y} x2={idx % 2 === 0 ? 299 : 296} y2={y} stroke="rgba(244,244,246,0.55)" strokeWidth="0.8" />
            ))}
            <rect x="297" y="84" width="53" height="26" rx="3" fill="rgba(5,5,5,0.78)" stroke="rgba(244,244,246,0.32)" strokeWidth="0.8" />
            <text x="302" y="95" textAnchor="start" fontSize="8.5" fontWeight="700" fill="#F4F4F6" fontFamily="JetBrains Mono, monospace">
              {altM === null ? "--" : altM.toFixed(1)} m
            </text>
            <text x="302" y="105" textAnchor="start" fontSize="7" fill="#A1A1AA" fontFamily="JetBrains Mono, monospace">
              ALT REL
            </text>
          </g>
        </svg>

        {/* Micro Telemetry Footer inside camera frame */}
        <div className="mc-cam-footer gcs-mono-num">
          <span>
            LAT: {hasGps ? lat.toFixed(5) : "--"} | LON: {hasGps ? lon.toFixed(5) : "--"}
          </span>
          <span className="mc-cam-target">
            DROP TARGET: {currentWp !== null ? `WP${currentWp}` : "STANDBY"}
          </span>
        </div>
      </div>
    </section>
  );
}
