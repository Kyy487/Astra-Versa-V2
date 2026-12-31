import type { KeyboardEvent, PointerEvent } from "react";
import type { DropRecord, SeedStatus } from "../../types";
import { fmtClock } from "../../utils/format";
import { SeedProgressRing } from "../shared/SeedProgressRing";

export interface SeederPanelProps {
  seed: SeedStatus | null | undefined;
  lastDrop: DropRecord | null;
  backendOnline: boolean;
  canDrop: boolean;
  dropDisabledReason: string;
  dropHold: number;
  busy: boolean;
  onStartHold: () => void;
  onCancelHold: () => void;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function SeederPanel({
  seed,
  lastDrop,
  backendOnline,
  canDrop,
  dropDisabledReason,
  dropHold,
  busy,
  onStartHold,
  onCancelHold,
}: SeederPanelProps) {
  const remaining = seed?.remaining ?? null;
  const loaded = seed?.loaded ?? null;
  const dropped = seed?.dropped ?? null;
  const hasSeed = remaining !== null && loaded !== null;
  const percent =
    hasSeed && loaded > 0 ? clamp((remaining / loaded) * 100, 0, 100) : null;

  const statusText = !backendOnline
    ? "OFFLINE"
    : !hasSeed
      ? "STANDBY"
      : remaining > 0
        ? "SIAP / READY"
        : "KOSONG";
  const statusTone = !backendOnline
    ? "is-muted"
    : !hasSeed
      ? "is-muted"
      : remaining > 0
        ? "is-ready"
        : "is-danger";

  const lastDropTime = lastDrop ? fmtClock(lastDrop.time) : "--";

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !canDrop) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    onStartHold();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onStartHold();
    } else if (event.key === "Escape") {
      onCancelHold();
    }
  }

  function handleKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      onCancelHold();
    }
  }

  return (
    <article className="ov-panel ov-seeder-panel" aria-label="Benih dan dropper">
      <div className="ov-panel-head">
        <h2>BENIH &amp; DROPPER</h2>
      </div>

      <div className="ov-seeder-top">
        <SeedProgressRing percent={percent} size={64} />

        <div className="ov-seeder-readout">
          <strong className="ov-seeder-amount gcs-mono-num">
            {hasSeed ? `${Math.round(remaining)} / ${Math.round(loaded)}` : "-- / --"}
            <small> butir</small>
          </strong>
          <span className="ov-seeder-label">Sisa Benih</span>
        </div>
      </div>

      <div className="ov-seeder-stats">
        <div className="ov-seeder-stat">
          <span className="ov-metric-k">STATUS</span>
          <strong className={`ov-seeder-stat-val ${statusTone}`}>{statusText}</strong>
        </div>
        <div className="ov-seeder-stat">
          <span className="ov-metric-k">DITABUR</span>
          <strong className="ov-seeder-stat-val gcs-mono-num">
            {dropped === null ? "--" : `${Math.round(dropped)} TITIK`}
          </strong>
        </div>
        <div className="ov-seeder-stat">
          <span className="ov-metric-k">DROP TERAKHIR</span>
          <strong className="ov-seeder-stat-val gcs-mono-num">{lastDropTime}</strong>
        </div>
      </div>

      <button
        type="button"
        className={`ov-drop-hold-btn${dropHold > 0 ? " is-holding" : ""}`}
        disabled={!canDrop}
        aria-label="Tahan 1,5 detik untuk drop benih"
        title={dropDisabledReason || "Tahan 1,5 detik untuk mengeksekusi drop benih"}
        onPointerDown={handlePointerDown}
        onPointerUp={onCancelHold}
        onPointerLeave={onCancelHold}
        onPointerCancel={onCancelHold}
        onBlur={onCancelHold}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
      >
        <span
          className="ov-drop-hold-fill"
          style={{ transform: `scaleX(${dropHold})` }}
          aria-hidden="true"
        />
        <span className="ov-drop-hold-label">
          {busy
            ? "[MENGIRIM PERINTAH DROP...]"
            : dropHold > 0
              ? `[MENAHAN ${Math.round(dropHold * 100)}% · LEPAS UNTUK BATAL]`
              : "[TAHAN 1.5s UNTUK DROP BENIH]"}
        </span>
      </button>
    </article>
  );
}
