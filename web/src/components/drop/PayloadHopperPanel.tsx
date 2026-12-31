import type { FormEvent } from "react";
import type { SeedStatus } from "../../types";
import { SeedProgressRing } from "../shared/SeedProgressRing";
import { PayloadRigViewport } from "./PayloadRigViewport";

export interface PayloadHopperPanelProps {
  seed: SeedStatus | null | undefined;
  backendOnline: boolean;
  servoChannel: number;
  thrustPercent: number;
  durationSec: number;
  rotorState: "AKTIF" | "STANDBY" | "OFFLINE";
  seedInput: string;
  onSeedInputChange: (value: string) => void;
  onSubmitSeed: (event: FormEvent) => void;
  seedBusy: boolean;
  canRefill: boolean;
}

export function PayloadHopperPanel({
  seed,
  backendOnline,
  servoChannel,
  thrustPercent,
  durationSec,
  rotorState,
  seedInput,
  onSeedInputChange,
  onSubmitSeed,
  seedBusy,
  canRefill,
}: PayloadHopperPanelProps) {
  const remaining = seed?.remaining ?? null;
  const loaded = seed?.loaded ?? null;
  const hasSeed = remaining !== null && loaded !== null;
  const percent =
    hasSeed && loaded > 0 ? Math.min(100, Math.max(0, (remaining / loaded) * 100)) : null;

  const statusChip = !backendOnline
    ? { label: "OFFLINE", cls: "is-muted" }
    : !hasSeed
      ? { label: "STANDBY", cls: "is-muted" }
      : remaining > 0
        ? { label: "SIAP", cls: "is-ready" }
        : { label: "KOSONG", cls: "is-danger" };

  return (
    <article className="drp-panel drp-hopper-panel" aria-label="Payload rig dan instrumentasi hopper">
      <div className="drp-panel-head">
        <h2>PAYLOAD RIG &amp; HOPPER INSTRUMENTATION</h2>
      </div>

      {/* Top ~58%: Modular PayloadRigViewport */}
      <div className="drp-rig-wrap">
        <PayloadRigViewport
          servoChannel={servoChannel}
          thrustPercent={thrustPercent}
          durationSec={durationSec}
          rotorState={rotorState}
        />
      </div>

      {/* Bottom ~42%: Seed Status Ring + Refill Form */}
      <div className="drp-hopper-bottom">
        <div className="drp-seed-col">
          <SeedProgressRing percent={percent} size={56} />
          <div className="drp-seed-copy">
            <strong className="gcs-mono-num">
              {hasSeed ? `${Math.round(remaining)} / ${Math.round(loaded)}` : "-- / --"}
              <small> butir</small>
            </strong>
            <span className="ov-metric-k">SISA BENIH</span>
            <span className={`drp-seed-pill gcs-mono-num ${statusChip.cls}`}>{statusChip.label}</span>
          </div>
        </div>

        <form className="drp-refill-form" onSubmit={onSubmitSeed}>
          <span className="ov-metric-k">FORM ISI ULANG BENIH</span>
          <label className="drp-refill-field">
            <span className="sr-only">Jumlah Butir</span>
            <input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              className="drp-input gcs-mono-num"
              value={seedInput}
              onChange={(e) => onSeedInputChange(e.target.value)}
              placeholder="Jumlah Butir"
              aria-label="Jumlah butir benih"
            />
          </label>

          <div className="drp-quick-row" role="group" aria-label="Preset isi ulang butir">
            {[50, 100, 250].map((qty) => (
              <button
                key={qty}
                type="button"
                className="drp-quick-btn gcs-mono-num"
                onClick={() => onSeedInputChange(String(qty))}
              >
                +{qty}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="drp-white-btn"
            disabled={!canRefill || seedBusy}
            title={!canRefill ? "Backend/MQTT offline" : "Muat ulang kapasitas benih ke backend"}
          >
            {seedBusy ? "MEMUAT..." : "Muat Benih"}
          </button>
        </form>
      </div>
    </article>
  );
}
