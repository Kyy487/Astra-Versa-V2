import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { DropExecutionPanel } from "../components/drop/DropExecutionPanel";
import { DropperParameterPanel, type DropConfigSyncState } from "../components/drop/DropperParameterPanel";
import { DropSequencerPanel, type DropExportKind } from "../components/drop/DropSequencerPanel";
import { PayloadHopperPanel } from "../components/drop/PayloadHopperPanel";
import { SeedingTrajectoryMap, type TrackPoint } from "../components/drop/SeedingTrajectoryMap";
import { CommandShell } from "../components/layout/CommandShell";
import { useToast } from "../components/ui/Toast";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDropHold } from "../hooks/useDropHold";
import { useDroneStore } from "../store/droneStore";
import type { DropConfig, SeedConfig, ThrusterStopResponse } from "../types";
import { DEFAULT_DROP_CONFIG } from "../utils/constants";
import { toCsv } from "../utils/format";
import { exportDropsExcel, exportDropsPdf } from "../utils/reports";
import "../styles/overview.css";
import "../styles/drop-page.css";

const CFG_KEY = "astra.drop.config.v1";
const TRACK_KEY = "astra.drop.track.v1";
const MAX_TRACK = 2000;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function loadCfg() {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) {
      return {
        thrust_percent: DEFAULT_DROP_CONFIG.thrust_percent,
        duration_s: DEFAULT_DROP_CONFIG.duration_s,
      };
    }
    const p = JSON.parse(raw) as { thrust_percent?: unknown; duration_s?: unknown };
    const thrust = Number(p.thrust_percent);
    const duration = Number(p.duration_s);
    return {
      thrust_percent: Number.isFinite(thrust)
        ? clamp(thrust, 0, 100)
        : DEFAULT_DROP_CONFIG.thrust_percent,
      duration_s: Number.isFinite(duration)
        ? clamp(duration, 0.1, 10)
        : DEFAULT_DROP_CONFIG.duration_s,
    };
  } catch {
    return {
      thrust_percent: DEFAULT_DROP_CONFIG.thrust_percent,
      duration_s: DEFAULT_DROP_CONFIG.duration_s,
    };
  }
}

function saveCfg(v: { thrust_percent: number; duration_s: number }) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

function loadTrack(): TrackPoint[] {
  try {
    const raw = localStorage.getItem(TRACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p) => {
        const r = p as Partial<TrackPoint>;
        const lat = Number(r.lat);
        const lon = Number(r.lon);
        const time = Number(r.time);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return { lat, lon, time: Number.isFinite(time) ? time : Date.now() } as TrackPoint;
      })
      .filter((p): p is TrackPoint => p !== null)
      .slice(-MAX_TRACK);
  } catch {
    return [];
  }
}

function saveTrack(points: TrackPoint[]) {
  try {
    localStorage.setItem(TRACK_KEY, JSON.stringify(points.slice(-MAX_TRACK)));
  } catch {
    /* ignore */
  }
}

function samePoint(a: TrackPoint | undefined, lat: number, lon: number): boolean {
  if (!a) return false;
  return Math.abs(a.lat - lat) < 0.00001 && Math.abs(a.lon - lon) < 0.00001;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DropControlPage() {
  const status = useDroneStore((s) => s.status);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const drops = useDropHistory(lastDrop);
  const { push: toast } = useToast();

  const [cfg, setCfg] = useState(loadCfg);
  const [syncState, setSyncState] = useState<DropConfigSyncState>("local");
  const [seedInput, setSeedInput] = useState("100");
  const [actionBusy, setActionBusy] = useState<"seed" | "config" | "stop" | null>(null);
  const [track, setTrack] = useState<TrackPoint[]>(loadTrack);
  const busyRef = useRef<typeof actionBusy>(null);

  useEffect(() => {
    busyRef.current = actionBusy;
  }, [actionBusy]);

  const {
    dropBusy,
    dropHold,
    canDrop,
    dropDisabledReason,
    startDropHold,
    cancelDropHold,
  } = useDropHold({ enableSpaceShortcut: true });

  // Append valid GPS points to local mission track
  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const hasDronePos =
    droneLat !== null &&
    droneLon !== null &&
    Number.isFinite(droneLat) &&
    Number.isFinite(droneLon) &&
    !(droneLat === 0 && droneLon === 0);

  useEffect(() => {
    if (!hasDronePos) return;
    const lat = droneLat as number;
    const lon = droneLon as number;
    setTrack((prev) => {
      const last = prev[prev.length - 1];
      if (samePoint(last, lat, lon)) return prev;
      const next = [...prev, { lat, lon, time: Date.now() }].slice(-MAX_TRACK);
      saveTrack(next);
      return next;
    });
  }, [droneLat, droneLon, hasDronePos]);

  const trackDistanceM = useMemo(() => {
    if (track.length < 2) return 0;
    let total = 0;
    const R = 6371000;
    for (let i = 1; i < track.length; i += 1) {
      const a = track[i - 1];
      const b = track[i];
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLon = ((b.lon - a.lon) * Math.PI) / 180;
      const lat1 = (a.lat * Math.PI) / 180;
      const lat2 = (b.lat * Math.PI) / 180;
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      total += 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
    }
    return total;
  }, [track]);

  const ch9 = status?.servo?.channels?.find((c) => c.channel === 9);
  const rotorActive = dropBusy || dropHold > 0 || Boolean(ch9 && ch9.pwm > 1150);
  const rotorState: "AKTIF" | "STANDBY" | "OFFLINE" = rotorActive
    ? "AKTIF"
    : backendOnline
      ? "STANDBY"
      : "OFFLINE";

  const handleSubmitSeed = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const loaded = Math.floor(Number(seedInput));
      if (!Number.isFinite(loaded) || loaded < 1) {
        toast("Jumlah benih minimal 1 butir.", "error");
        return;
      }
      if (busyRef.current || !client || !backendOnline) {
        toast("Backend/MQTT offline: gagal memuat benih.", "error");
        return;
      }
      busyRef.current = "seed";
      setActionBusy("seed");
      try {
        await send<SeedConfig>("seed-load", { loaded });
        toast(`Berhasil memuat ${loaded} butir benih. Hitungan terjatuh direset.`, "ok");
      } catch (err) {
        toast(err instanceof Error ? err.message : String(err), "error");
      } finally {
        busyRef.current = null;
        setActionBusy(null);
      }
    },
    [backendOnline, client, seedInput, send, toast],
  );

  const handleSubmitConfig = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const thrust = clamp(Math.round(cfg.thrust_percent), 0, 100);
      const duration = clamp(Number(cfg.duration_s.toFixed(1)), 0.1, 10);
      const next = { thrust_percent: thrust, duration_s: duration };
      setCfg(next);
      saveCfg(next);

      if (!client || !backendOnline) {
        setSyncState("local");
        toast("Setelan disimpan lokal. Akan disinkronkan saat backend online.", "info");
        return;
      }
      if (busyRef.current) return;
      busyRef.current = "config";
      setActionBusy("config");
      setSyncState("saving");
      try {
        await send<DropConfig>("drop-config", {
          thrust_percent: thrust,
          duration_s: duration,
        });
        setSyncState("synced");
        toast("Parameter dropper tersinkron ke backend.", "ok");
      } catch (err) {
        setSyncState("error");
        toast(err instanceof Error ? err.message : "Gagal menyinkronkan parameter.", "error");
      } finally {
        busyRef.current = null;
        setActionBusy(null);
      }
    },
    [backendOnline, cfg.duration_s, cfg.thrust_percent, client, send, toast],
  );

  const handleStopThruster = useCallback(async () => {
    if (busyRef.current || !client || !backendOnline) return;
    busyRef.current = "stop";
    setActionBusy("stop");
    try {
      const res = await send<ThrusterStopResponse>("thruster-stop");
      toast(
        res.stopped ? "Perintah stop thruster terkirim." : "Thruster sudah dalam keadaan berhenti.",
        res.stopped ? "ok" : "info",
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err), "error");
    } finally {
      busyRef.current = null;
      setActionBusy(null);
    }
  }, [backendOnline, client, send, toast]);

  const handleResetTrack = useCallback(() => {
    setTrack([]);
    try {
      localStorage.removeItem(TRACK_KEY);
    } catch {
      /* ignore */
    }
    toast("Jejak GPS misi direset.", "info");
  }, [toast]);

  const handleExport = useCallback(
    (kind: DropExportKind) => {
      if (drops.length === 0) {
        toast("Belum ada data drop untuk diekspor.", "info");
        return;
      }
      if (kind === "csv") {
        downloadBlob(
          new Blob([toCsv(drops)], { type: "text/csv;charset=utf-8;" }),
          `astra-drop-${Date.now()}.csv`,
        );
      } else if (kind === "json") {
        downloadBlob(
          new Blob([JSON.stringify(drops, null, 2)], { type: "application/json" }),
          `astra-drop-${Date.now()}.json`,
        );
      } else if (kind === "pdf") {
        exportDropsPdf(drops);
      } else if (kind === "excel") {
        exportDropsExcel(drops);
      }
      toast(`Riwayat drop diekspor (${kind.toUpperCase()}).`, "ok");
    },
    [drops, toast],
  );

  return (
    <CommandShell
      contextTitle="Penaburan Benih"
      contextSub="PENABURAN BENIH // PANORAMIC MISSION CONTROL · ITENAS BANDUNG"
      mainClassName="command-main--drop"
    >
      <div className="drp-page">
        {/* Top Row (~72% height): 3-Column Bento */}
        <div className="drp-row-top">
          <PayloadHopperPanel
            seed={status?.seed}
            backendOnline={backendOnline}
            servoChannel={DEFAULT_DROP_CONFIG.servo_channel}
            thrustPercent={cfg.thrust_percent}
            durationSec={cfg.duration_s}
            rotorState={rotorState}
            seedInput={seedInput}
            onSeedInputChange={setSeedInput}
            onSubmitSeed={(e) => void handleSubmitSeed(e)}
            seedBusy={actionBusy === "seed"}
            canRefill={Boolean(client) && backendOnline}
          />

          <SeedingTrajectoryMap
            status={status}
            track={track}
            drops={drops}
            trackDistanceM={trackDistanceM}
            onResetTrack={handleResetTrack}
          />

          <DropSequencerPanel
            drops={drops}
            seedDropped={status?.seed?.dropped ?? null}
            onExport={handleExport}
          />
        </div>

        {/* Bottom Row (compact locked height ~155px-170px): 2-Column Split */}
        <div className="drp-row-bottom">
          <DropperParameterPanel
            thrustPercent={cfg.thrust_percent}
            durationSec={cfg.duration_s}
            syncState={syncState}
            saving={actionBusy === "config"}
            onChangeThrust={(val) => {
              setSyncState("local");
              setCfg((prev) => ({ ...prev, thrust_percent: val }));
            }}
            onChangeDuration={(val) => {
              setSyncState("local");
              setCfg((prev) => ({ ...prev, duration_s: val }));
            }}
            onSubmit={(e) => void handleSubmitConfig(e)}
          />

          <DropExecutionPanel
            status={status}
            backendOnline={backendOnline}
            canDrop={canDrop}
            dropDisabledReason={dropDisabledReason}
            dropHold={dropHold}
            dropBusy={dropBusy}
            stopBusy={actionBusy === "stop"}
            canStop={Boolean(client) && backendOnline}
            dropsCount={drops.length}
            onStartHold={startDropHold}
            onCancelHold={cancelDropHold}
            onStopThruster={() => void handleStopThruster()}
          />
        </div>
      </div>
    </CommandShell>
  );
}
