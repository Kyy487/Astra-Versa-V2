import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CommandShell } from "../components/layout/CommandShell";
import { useToast } from "../components/ui/Toast";
import { FlightSafetyStrip } from "../components/weather/FlightSafetyStrip";
import { ForecastMatrixPanel } from "../components/weather/ForecastMatrixPanel";
import { WeatherRigViewport } from "../components/weather/WeatherRigViewport";
import { WeatherTrendScope, type TrendEntry } from "../components/weather/WeatherTrendScope";
import { WindCompassDial } from "../components/weather/WindCompassDial";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { isValidCoord } from "../utils/geo";
import { pickCurrentSlot, slotMs } from "../utils/weather";
import "../styles/weather-page.css";

export function WeatherPage() {
  const status = useDroneStore((state) => state.status);
  const weatherUseManual = useSettingsStore((state) => state.weatherUseManual);
  const weatherLat = useSettingsStore((state) => state.weatherLat);
  const weatherLon = useSettingsStore((state) => state.weatherLon);
  const setWeatherUseManual = useSettingsStore((state) => state.setWeatherUseManual);
  const setWeatherLat = useSettingsStore((state) => state.setWeatherLat);
  const setWeatherLon = useSettingsStore((state) => state.setWeatherLon);
  const { push: toast } = useToast();

  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(-1);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [draftManual, setDraftManual] = useState(weatherUseManual);
  const [draftLat, setDraftLat] = useState(weatherLat);
  const [draftLon, setDraftLon] = useState(weatherLon);

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid =
    manualFilled &&
    Number.isFinite(manualLat) &&
    Number.isFinite(manualLon) &&
    isValidCoord(manualLat, manualLon);

  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const droneValid =
    droneLat != null && droneLon != null && isValidCoord(droneLat, droneLon);

  const usingDefault = !weatherUseManual && !droneValid;
  const lat = weatherUseManual
    ? manualValid
      ? manualLat
      : null
    : droneValid
      ? droneLat
      : DEFAULT_MAP_CENTER.lat;
  const lon = weatherUseManual
    ? manualValid
      ? manualLon
      : null
    : droneValid
      ? droneLon
      : DEFAULT_MAP_CENTER.lon;

  const weather = useWeather(lat, lon);
  const current = useMemo(() => pickCurrentSlot(weather.slots), [weather.slots]);

  const currentIndex = useMemo(() => {
    if (!current) return weather.slots.length > 0 ? 0 : -1;
    const idx = weather.slots.findIndex((s) => s === current);
    if (idx >= 0) return idx;
    const ms = slotMs(current);
    const idx2 = weather.slots.findIndex((s) => slotMs(s) === ms);
    return idx2 >= 0 ? idx2 : 0;
  }, [weather.slots, current]);

  useEffect(() => {
    if (weather.slots.length === 0) {
      setSelectedSlotIndex(-1);
      return;
    }
    setSelectedSlotIndex((prev) =>
      prev >= 0 && prev < weather.slots.length ? prev : currentIndex,
    );
  }, [weather.slots, currentIndex]);

  const selectedSlot =
    selectedSlotIndex >= 0 && selectedSlotIndex < weather.slots.length
      ? weather.slots[selectedSlotIndex]
      : current;

  // Build 24-hour window (up to 9 slots of 3-hour increments) starting near current slot
  const trendEntries = useMemo<TrendEntry[]>(() => {
    if (weather.slots.length === 0) return [];
    const now = Date.now();
    const upcoming: TrendEntry[] = [];
    weather.slots.forEach((slot, index) => {
      const ms = slotMs(slot);
      if (!Number.isNaN(ms) && ms >= now - 3 * 60 * 60 * 1000) {
        upcoming.push({ slot, index });
      }
    });
    const base =
      upcoming.length >= 2
        ? upcoming
        : weather.slots.map((slot, index) => ({ slot, index }));
    return base.slice(0, 9);
  }, [weather.slots]);

  const loading = weather.status === "loading";

  const openLocationModal = () => {
    setDraftManual(weatherUseManual);
    setDraftLat(weatherLat || DEFAULT_MAP_CENTER.lat.toFixed(6));
    setDraftLon(weatherLon || DEFAULT_MAP_CENTER.lon.toFixed(6));
    setLocModalOpen(true);
  };

  const handleSaveLocation = (e: FormEvent) => {
    e.preventDefault();
    if (draftManual) {
      const nLat = Number(draftLat);
      const nLon = Number(draftLon);
      if (!Number.isFinite(nLat) || !Number.isFinite(nLon) || !isValidCoord(nLat, nLon)) {
        toast("Koordinat manual tidak valid. Periksa Latitude & Longitude.", "error");
        return;
      }
      setWeatherLat(draftLat.trim());
      setWeatherLon(draftLon.trim());
      setWeatherUseManual(true);
      toast("Lokasi prakiraan BMKG diperbarui ke koordinat manual.", "ok");
    } else {
      setWeatherUseManual(false);
      toast("Lokasi cuaca mengikuti GPS drone (fallback ITENAS Bandung).", "ok");
    }
    setLocModalOpen(false);
  };

  return (
    <CommandShell
      contextTitle="Cuaca & Meteorologi"
      contextSub="CUACA & METEOROLOGI // CAD SENSOR RIG & BMKG MATRIX · ITENAS BANDUNG"
      mainClassName="command-main--weather"
    >
      <div className="wx-page">
        {/* Left Open-Canvas (~68%): Dual-Instrument Rig + Safety Strip + 24H Multi-Trace */}
        <div className="wx-left-col">
          <section className="wx-diag-stage" aria-label="Diagnosa meteorologi dan instrumen rig">
            <div className="wx-stage-grid" aria-hidden="true" />

            <h1 className="wx-diag-title">DIAGNOSA METEOROLOGI &amp; INSTRUMEN RIG</h1>

            <div className="wx-dual-grid">
              <WindCompassDial slot={selectedSlot} loading={loading} />
              <WeatherRigViewport slot={selectedSlot} />
            </div>
          </section>

          <FlightSafetyStrip slot={selectedSlot} />

          <WeatherTrendScope
            entries={trendEntries}
            selectedSlotIndex={selectedSlotIndex}
            onSelectSlot={setSelectedSlotIndex}
          />
        </div>

        {/* Right Column (~32%): Location, Safe Window & 19-Slot BMKG Timeline Matrix */}
        <ForecastMatrixPanel
          location={weather.location}
          usingDefault={usingDefault || weather.source === "default"}
          lat={lat}
          lon={lon}
          loading={loading}
          error={
            weatherUseManual && !manualValid
              ? "Koordinat manual belum valid. Klik Atur Lokasi."
              : weather.status === "error"
                ? weather.error || "Gagal memuat data BMKG."
                : null
          }
          slots={weather.slots}
          selectedSlotIndex={selectedSlotIndex}
          analysisDate={selectedSlot?.analysis_date}
          onSelectSlot={setSelectedSlotIndex}
          onReload={weather.reload}
          onOpenLocationModal={openLocationModal}
        />
      </div>

      {/* Inline Dark Modal for Atur Lokasi */}
      {locModalOpen ? (
        <div
          className="wx-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wx-loc-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocModalOpen(false);
          }}
        >
          <form className="wx-modal-card" onSubmit={handleSaveLocation}>
            <div className="wx-modal-head">
              <h2 id="wx-loc-modal-title" className="wx-modal-title">
                ATUR LOKASI PRAKIRAAN BMKG
              </h2>
              <button
                type="button"
                className="wx-modal-close"
                aria-label="Tutup dialog"
                onClick={() => setLocModalOpen(false)}
              >
                &times;
              </button>
            </div>

            <div className="wx-modal-modes" role="group" aria-label="Sumber koordinat cuaca">
              <button
                type="button"
                className={`wx-mode-btn${!draftManual ? " is-active" : ""}`}
                aria-pressed={!draftManual}
                onClick={() => setDraftManual(false)}
              >
                GPS Drone / Default ITENAS
              </button>
              <button
                type="button"
                className={`wx-mode-btn${draftManual ? " is-active" : ""}`}
                aria-pressed={draftManual}
                onClick={() => setDraftManual(true)}
              >
                Koordinat Manual
              </button>
            </div>

            {draftManual ? (
              <div className="wx-modal-inputs">
                <label className="wx-modal-field">
                  <span>Latitude</span>
                  <input
                    className="wx-modal-input gcs-mono-num"
                    type="text"
                    inputMode="decimal"
                    value={draftLat}
                    onChange={(e) => setDraftLat(e.target.value)}
                    placeholder="-6.897198"
                  />
                </label>
                <label className="wx-modal-field">
                  <span>Longitude</span>
                  <input
                    className="wx-modal-input gcs-mono-num"
                    type="text"
                    inputMode="decimal"
                    value={draftLon}
                    onChange={(e) => setDraftLon(e.target.value)}
                    placeholder="107.636371"
                  />
                </label>
                <button
                  type="button"
                  className="wx-preset-itenas gcs-mono-num"
                  onClick={() => {
                    setDraftLat(DEFAULT_MAP_CENTER.lat.toFixed(6));
                    setDraftLon(DEFAULT_MAP_CENTER.lon.toFixed(6));
                  }}
                >
                  Isi Preset ITENAS Bandung (-6.897198, 107.636371)
                </button>
              </div>
            ) : (
              <p className="wx-modal-note">
                Prakiraan BMKG akan otomatis mengikuti koordinat GPS drone saat online, dan memakai lokasi default ITENAS Bandung saat GPS standby.
              </p>
            )}

            <div className="wx-modal-foot">
              <Link className="wx-modal-settings-link" to="/settings">
                Buka Pengaturan Lengkap
              </Link>
              <div className="wx-modal-btns">
                <button
                  type="button"
                  className="wx-modal-btn-sec"
                  onClick={() => setLocModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="wx-modal-btn-pri">
                  Terapkan
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </CommandShell>
  );
}
