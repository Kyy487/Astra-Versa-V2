import { useCallback } from "react";
import { CommandShell } from "../components/layout/CommandShell";
import { AttitudeActuatorPanel } from "../components/overview/AttitudeActuatorPanel";
import { DroneBlueprintCanvas } from "../components/overview/DroneBlueprintCanvas";
import { DropHistoryPanel } from "../components/overview/DropHistoryPanel";
import { LiveMiniMap } from "../components/overview/LiveMiniMap";
import { NavigationPanel, type FlightModeOption } from "../components/overview/NavigationPanel";
import { PowercellPanel } from "../components/overview/PowercellPanel";
import { SeederPanel } from "../components/overview/SeederPanel";
import { WeatherSummaryPanel } from "../components/overview/WeatherSummaryPanel";
import { useToast } from "../components/ui/Toast";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDropHold } from "../hooks/useDropHold";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import "../styles/overview.css";

export function DashboardPage() {
  const status = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const history = useDroneStore((state) => state.history);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);
  const { push: toast } = useToast();

  const {
    dropBusy,
    dropHold,
    canDrop,
    dropDisabledReason,
    startDropHold,
    cancelDropHold,
  } = useDropHold({ enableSpaceShortcut: true });

  const seed = status?.seed ?? null;

  const hasDroneGps = Boolean(
    status &&
      status.lat !== null &&
      status.lon !== null &&
      Number.isFinite(status.lat) &&
      Number.isFinite(status.lon),
  );
  const weatherCoord = hasDroneGps
    ? { lat: status!.lat as number, lon: status!.lon as number }
    : DEFAULT_MAP_CENTER;
  const weather = useWeather(weatherCoord.lat, weatherCoord.lon);

  const lastDropRecord = lastDrop ?? (drops.length > 0 ? drops[drops.length - 1] : null);

  const handleSelectMode = useCallback(
    (mode: FlightModeOption) => {
      if (!backendOnline || !status?.connected) {
        toast("Pixhawk offline: mode terbang tidak dapat diubah.", "error");
        return;
      }
      toast(
        `Permintaan mode ${mode}: backend saat ini hanya membaca mode dari Pixhawk (read-only). Ubah mode melalui RC atau Mission Planner.`,
        "info",
      );
    },
    [backendOnline, status?.connected, toast],
  );

  return (
    <CommandShell
      contextTitle="Overview"
      contextSub="SISTEM KONTROL UTAMA // OVERVIEW · ITENAS BANDUNG"
      mainClassName="command-main--overview"
    >
      <section className="ov-grid" aria-label="Dashboard utama Astra Versa GCS">
        {/* Left Column (~26%) */}
        <div className="ov-col ov-col-left">
          <NavigationPanel
            status={status}
            backendOnline={backendOnline}
            onSelectMode={handleSelectMode}
          />
          <SeederPanel
            seed={seed}
            lastDrop={lastDropRecord}
            backendOnline={backendOnline}
            canDrop={canDrop}
            dropDisabledReason={dropDisabledReason}
            dropHold={dropHold}
            busy={dropBusy}
            onStartHold={startDropHold}
            onCancelHold={cancelDropHold}
          />
          <DropHistoryPanel drops={drops} />
        </div>

        {/* Center Column (~46%) */}
        <div className="ov-col ov-col-center">
          <DroneBlueprintCanvas
            status={status}
            seederActive={dropBusy || dropHold > 0}
          />
          <AttitudeActuatorPanel
            status={status}
            backendOnline={backendOnline}
          />
        </div>

        {/* Right Column (~28%) */}
        <div className="ov-col ov-col-right">
          <PowercellPanel status={status} />
          <LiveMiniMap status={status} history={history} drops={drops} />
          <WeatherSummaryPanel weather={weather} hasDroneGps={hasDroneGps} />
        </div>
      </section>
    </CommandShell>
  );
}
