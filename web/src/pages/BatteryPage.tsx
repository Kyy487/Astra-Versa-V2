import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BatteryConfigCyclesPanel,
  type BatteryCycleRecord,
} from "../components/battery/BatteryConfigCyclesPanel";
import { MultiTracePowerScope } from "../components/battery/MultiTracePowerScope";
import { SpatialPowerMeshCanvas } from "../components/battery/SpatialPowerMeshCanvas";
import { CommandShell } from "../components/layout/CommandShell";
import { useToast } from "../components/ui/Toast";
import { useDroneStore } from "../store/droneStore";
import type { BatteryConfig } from "../types";
import "../styles/battery-page.css";

const CFG_KEY = "astra.battery.config.v1";
const CYCLES_KEY = "astra.battery.cycles.v1";

interface StoredBatteryCfg {
  capacity_mah: number;
  cells: number;
  min_safe_percent: number;
}

const DEFAULT_CFG: StoredBatteryCfg = {
  capacity_mah: 10000,
  cells: 4,
  min_safe_percent: 25,
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function inferCellsFromVoltage(voltage: number): number {
  if (voltage > 17.5) return 6;
  if (voltage >= 13.5) return 4;
  return 3;
}

function readCfg(): StoredBatteryCfg {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) return DEFAULT_CFG;
    const p = JSON.parse(raw) as Partial<StoredBatteryCfg>;
    const cap = Number(p.capacity_mah);
    const cells = Number(p.cells);
    const safe = Number(p.min_safe_percent);
    return {
      capacity_mah: Number.isFinite(cap) && cap > 0 ? Math.round(cap) : DEFAULT_CFG.capacity_mah,
      cells: Number.isFinite(cells) ? Math.round(clamp(cells, 2, 12)) : DEFAULT_CFG.cells,
      min_safe_percent: Number.isFinite(safe)
        ? Math.round(clamp(safe, 5, 80))
        : DEFAULT_CFG.min_safe_percent,
    };
  } catch {
    return DEFAULT_CFG;
  }
}

function writeCfg(v: StoredBatteryCfg) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(v));
  } catch {
    // Ignore storage quota errors
  }
}

function readCycles(): BatteryCycleRecord[] {
  try {
    const raw = localStorage.getItem(CYCLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is BatteryCycleRecord =>
          Boolean(x) &&
          typeof x === "object" &&
          typeof (x as BatteryCycleRecord).at === "number" &&
          typeof (x as BatteryCycleRecord).no === "number",
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

function writeCycles(list: BatteryCycleRecord[]) {
  try {
    localStorage.setItem(CYCLES_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function BatteryPage() {
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const status = useDroneStore((s) => s.status);
  const history = useDroneStore((s) => s.history);
  const client = useDroneStore((s) => s.client);
  const send = useDroneStore((s) => s.send);
  const { push: toast } = useToast();

  const battery = status?.battery ?? null;
  const power = status?.power ?? null;
  const armed = status?.armed ?? false;

  const [cfg, setCfg] = useState<StoredBatteryCfg>(() => readCfg());
  const [capTouched, setCapTouched] = useState(false);
  const [cellsTouched, setCellsTouched] = useState(false);
  const [cycles, setCycles] = useState<BatteryCycleRecord[]>(() => readCycles());
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);

  // Sync capacity from backend status unless user has manually edited it
  useEffect(() => {
    if (capTouched) return;
    const cap = battery?.capacity_mah;
    if (typeof cap === "number" && Number.isFinite(cap) && cap > 0) {
      const rounded = Math.round(cap);
      setCfg((prev) => (prev.capacity_mah === rounded ? prev : { ...prev, capacity_mah: rounded }));
    }
  }, [battery?.capacity_mah, capTouched]);

  // Auto-detect cell count (S) from explicit per-cell telemetry or live pack voltage unless user manually overrides
  const rawCellArrayLen = useMemo(() => {
    const raw = power?.cell_voltages_v;
    if (!Array.isArray(raw)) return 0;
    return raw.filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0).length;
  }, [power?.cell_voltages_v]);

  useEffect(() => {
    if (cellsTouched) return;
    if (rawCellArrayLen >= 2 && rawCellArrayLen <= 12) {
      setCfg((prev) => (prev.cells === rawCellArrayLen ? prev : { ...prev, cells: rawCellArrayLen }));
      return;
    }
    const v = status?.voltage;
    if (typeof v === "number" && Number.isFinite(v) && v > 6) {
      const inferred = inferCellsFromVoltage(v);
      setCfg((prev) => (prev.cells === inferred ? prev : { ...prev, cells: inferred }));
    }
  }, [cellsTouched, rawCellArrayLen, status?.voltage]);

  // Persist local configuration edits
  useEffect(() => {
    writeCfg(cfg);
  }, [cfg]);

  // Derive per-cell voltages (real array from backend when present, otherwise pack average when live, or null when offline)
  const { cellVoltages, hasRealPerCell, cellDeltaV } = useMemo(() => {
    const rawCells = power?.cell_voltages_v;
    const validRaw = Array.isArray(rawCells)
      ? rawCells.filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0)
      : [];

    if (validRaw.length > 0) {
      const arr: (number | null)[] = Array.from({ length: cfg.cells }, (_, i) => validRaw[i] ?? null);
      const minV = Math.min(...validRaw);
      const maxV = Math.max(...validRaw);
      return {
        cellVoltages: arr,
        hasRealPerCell: true,
        cellDeltaV: validRaw.length >= 2 ? maxV - minV : 0,
      };
    }

    const packV =
      typeof status?.voltage === "number" && Number.isFinite(status.voltage) && status.voltage > 0
        ? status.voltage
        : null;

    if (packV != null && cfg.cells > 0) {
      const avg = packV / cfg.cells;
      return {
        cellVoltages: Array.from({ length: cfg.cells }, () => avg),
        hasRealPerCell: false,
        cellDeltaV: null,
      };
    }

    return {
      cellVoltages: Array.from({ length: cfg.cells }, () => null),
      hasRealPerCell: false,
      cellDeltaV: null,
    };
  }, [cfg.cells, power?.cell_voltages_v, status?.voltage]);

  const canSave = !saving && Boolean(client) && backendOnline && !armed;

  const handleChangeCapacity = (val: number) => {
    setCapTouched(true);
    setSaveMsg(null);
    setCfg((prev) => ({ ...prev, capacity_mah: Math.max(100, Math.round(val)) }));
  };

  const handleChangeCells = (val: number) => {
    setCellsTouched(true);
    setSaveMsg(null);
    setCfg((prev) => ({ ...prev, cells: Math.round(clamp(val, 2, 12)) }));
  };

  const handleChangeMinSafe = (val: number) => {
    setSaveMsg(null);
    setCfg((prev) => ({ ...prev, min_safe_percent: Math.round(clamp(val, 5, 80)) }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: StoredBatteryCfg = {
      capacity_mah: Math.max(100, Math.round(cfg.capacity_mah)),
      cells: Math.round(clamp(cfg.cells, 2, 12)),
      min_safe_percent: Math.round(clamp(cfg.min_safe_percent, 5, 80)),
    };
    setCfg(payload);
    writeCfg(payload);
    setCellsTouched(true);

    if (!client || !backendOnline || armed) {
      setSaveError(true);
      setSaveMsg(!backendOnline ? "Backend/MQTT offline. Eksekusi dikunci." : "Disarm drone sebelum reset siklus.");
      return;
    }

    setSaving(true);
    setSaveMsg(null);
    setSaveError(false);
    try {
      await send<BatteryConfig>("battery", payload);
      const usedMah =
        typeof battery?.used_mah === "number" && Number.isFinite(battery.used_mah)
          ? Math.max(0, Math.round(battery.used_mah))
          : 0;
      const snapVoltage =
        typeof status?.voltage === "number" && Number.isFinite(status.voltage) && status.voltage > 0
          ? status.voltage
          : null;

      const nextEntry: BatteryCycleRecord = {
        id: Date.now(),
        no: (cycles[0]?.no ?? cycles.length) + 1,
        at: Date.now(),
        cells: payload.cells,
        capacityMah: payload.capacity_mah,
        usedMah,
        voltage: snapVoltage,
      };
      const nextCycles = [nextEntry, ...cycles].slice(0, 30);
      setCycles(nextCycles);
      writeCycles(nextCycles);
      setCapTouched(false);
      setSaveMsg("Profil tersimpan. Hitungan mAh terpakai di-reset.");
      toast("Profil baterai disimpan & siklus di-reset.", "ok");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan konfigurasi baterai.";
      setSaveError(true);
      setSaveMsg(msg);
      toast(`Gagal menyimpan baterai: ${msg}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <CommandShell
      contextTitle="Baterai & Daya"
      contextSub="BATERAI & DAYA // SPATIAL POWER-MESH & VOLUMETRIC ENERGY HUB · ITENAS BANDUNG"
      mainClassName="command-main--battery"
    >
      <div className="spm-page">
        {/* Left Open-Canvas (~71%): Spatial Power-Mesh + Multi-Trace Oscilloscope */}
        <div className="spm-left-col">
          <SpatialPowerMeshCanvas
            status={status}
            backendOnline={backendOnline}
            cells={cfg.cells}
            capacityMah={cfg.capacity_mah}
            minSafePercent={cfg.min_safe_percent}
            cellVoltages={cellVoltages}
            hasRealPerCell={hasRealPerCell}
            cellDeltaV={cellDeltaV}
          />
          <MultiTracePowerScope history={history} cells={cfg.cells} />
        </div>

        {/* Right Panel (~29%): Safety Config + Cycle History */}
        <BatteryConfigCyclesPanel
          capacityMah={cfg.capacity_mah}
          cells={cfg.cells}
          minSafePercent={cfg.min_safe_percent}
          backendOnline={backendOnline}
          armed={armed}
          saving={saving}
          canSave={canSave}
          saveMsg={saveMsg}
          saveError={saveError}
          cycles={cycles}
          onChangeCapacity={handleChangeCapacity}
          onChangeCells={handleChangeCells}
          onChangeMinSafe={handleChangeMinSafe}
          onSubmit={(e) => void handleSubmit(e)}
        />
      </div>
    </CommandShell>
  );
}
