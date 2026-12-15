import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, Eye, EyeOff, MapPin, Radio, RefreshCw, Save, Server, Upload, Wifi } from "lucide-react";
import { CommandShell } from "../components/layout/CommandShell";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { DEFAULT_MAP_CENTER } from "../utils/constants";
import { fmtCoord } from "../utils/format";
import { isValidCoord } from "../utils/geo";
import "../styles/settings-page.css";

type PingState = { status: "idle" | "loading" | "ok" | "error"; ms: number | null; message: string };

const LAST_SAVED_KEY = "astra.settings.lastSavedAt";
const JAKARTA = { lat: -6.2, lon: 106.816666 };

function readLastSaved(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SAVED_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}
function writeLastSaved(ts: number) {
  try { localStorage.setItem(LAST_SAVED_KEY, String(ts)); } catch { /* ignore */ }
}
function fmtSaved(ts: number | null): string {
  if (!ts) return "--";
  try {
    return new Date(ts).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "--";
  }
}
function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}
function coordPairValid(latStr: string, lonStr: string): boolean {
  const lat = Number(latStr);
  const lon = Number(lonStr);
  return latStr.trim() !== "" && lonStr.trim() !== "" && Number.isFinite(lat) && Number.isFinite(lon) && isValidCoord(lat, lon);
}

export function SettingsPage() {
  const apiUrl = useSettingsStore((s) => s.apiUrl);
  const username = useSettingsStore((s) => s.username);
  const password = useSettingsStore((s) => s.password);
  const brokerHost = useSettingsStore((s) => s.brokerHost);
  const weatherUseManual = useSettingsStore((s) => s.weatherUseManual);
  const weatherLat = useSettingsStore((s) => s.weatherLat);
  const weatherLon = useSettingsStore((s) => s.weatherLon);
  const setApiUrl = useSettingsStore((s) => s.setApiUrl);
  const setUsername = useSettingsStore((s) => s.setUsername);
  const setPassword = useSettingsStore((s) => s.setPassword);
  const setBrokerHost = useSettingsStore((s) => s.setBrokerHost);
  const setWeatherUseManual = useSettingsStore((s) => s.setWeatherUseManual);
  const setWeatherLat = useSettingsStore((s) => s.setWeatherLat);
  const setWeatherLon = useSettingsStore((s) => s.setWeatherLon);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);

  const client = useDroneStore((s) => s.client);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const status = useDroneStore((s) => s.status);

  const [saved, setSaved] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(() => readLastSaved());
  const [showPassword, setShowPassword] = useState(false);
  const [ping, setPing] = useState<PingState>({ status: "idle", ms: null, message: "Belum dites." });
  const [importMsg, setImportMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const resolvedApiUrl = (apiUrl ?? "").trim() || "http://localhost:8000";

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid = manualFilled && Number.isFinite(manualLat) && Number.isFinite(manualLon) && isValidCoord(manualLat, manualLon);
  const manualError = weatherUseManual && !manualValid ? "Isi latitude (-90..90) dan longitude (-180..180) yang valid." : "";

  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const droneHasFix = droneLat != null && droneLon != null && isValidCoord(droneLat, droneLon);

  const activeWeatherCoord = weatherUseManual
    ? (manualValid ? `${weatherLat.trim()}, ${weatherLon.trim()}` : "--")
    : (droneHasFix ? fmtCoord(droneLat as number, droneLon as number) : "--");

  const mqttConnected = !!client?.info?.connected;
  const wsActive = !!client && !!client.info?.connected;

  useEffect(() => {
    setSaved(false);
  }, [apiUrl, username, password, brokerHost, weatherUseManual, weatherLat, weatherLon]);

  async function handlePing() {
    const base = (apiUrl ?? "").trim() || "http://localhost:8000";
    const url = `${base.replace(/\/$/, "")}/mqtt`;
    setPing({ status: "loading", ms: null, message: "Menguji koneksi..." });
    const t0 = performance.now();
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      const ms = Math.round(performance.now() - t0);
      if (!res.ok) {
        setPing({ status: "error", ms, message: `HTTP ${res.status}` });
        return;
      }
      await res.json().catch(() => null);
      setPing({ status: "ok", ms, message: "Terhubung" });
    } catch (err) {
      const ms = Math.round(performance.now() - t0);
      const msg = err instanceof Error ? err.message : "Gagal";
      setPing({ status: "error", ms: Number.isFinite(ms) ? ms : null, message: msg || "Gagal" });
    }
  }

  function handleSave() {
    const ts = Date.now();
    writeLastSaved(ts);
    setLastSavedAt(ts);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  function handleReset() {
    resetDefaults();
    setImportMsg(null);
    setPing({ status: "idle", ms: null, message: "Belum dites." });
    const ts = Date.now();
    writeLastSaved(ts);
    setLastSavedAt(ts);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  function handleExport() {
    const payload = {
      apiUrl: (apiUrl ?? "").trim(),
      brokerHost: (brokerHost ?? "").trim(),
      username: username ?? "",
      weatherUseManual: !!weatherUseManual,
      weatherLat: weatherLat ?? "",
      weatherLon: weatherLon ?? "",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "astra-settings.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  function applyImport(obj: Record<string, unknown>) {
    let applied = 0;

    if ("apiUrl" in obj) {
      const v = asString(obj.apiUrl);
      if (v !== null) {
        const t = v.trim();
        if (t.length > 0) { setApiUrl(t); applied++; }
      }
    }
    if ("brokerHost" in obj) {
      const v = asString(obj.brokerHost);
      if (v !== null) {
        const t = v.trim();
        if (t.length > 0) { setBrokerHost(t); applied++; }
        // empty string provided: ignore to satisfy "non-kosong jika diisi"
      }
    }
    if ("username" in obj) {
      const v = asString(obj.username);
      if (v !== null) { setUsername(v); applied++; }
    }
    if ("weatherUseManual" in obj) {
      if (typeof obj.weatherUseManual === "boolean") { setWeatherUseManual(obj.weatherUseManual); applied++; }
    }

    const hasLat = "weatherLat" in obj;
    const hasLon = "weatherLon" in obj;
    if (hasLat || hasLon) {
      const latRaw = hasLat ? asString(obj.weatherLat) : null;
      const lonRaw = hasLon ? asString(obj.weatherLon) : null;
      const latStr = latRaw !== null ? latRaw.trim() : weatherLat.trim();
      const lonStr = lonRaw !== null ? lonRaw.trim() : weatherLon.trim();
      const bothEmpty = latStr === "" && lonStr === "";
      if (bothEmpty) {
        setWeatherLat("");
        setWeatherLon("");
        applied++;
      } else if (coordPairValid(latStr, lonStr)) {
        setWeatherLat(latStr);
        setWeatherLon(lonStr);
        applied++;
      }
      // invalid pair: ignore safely
    }

    return applied;
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isRecord(parsed)) {
        setImportMsg({ tone: "err", text: "Format JSON tidak valid (harus objek)." });
        return;
      }
      const applied = applyImport(parsed);
      if (applied === 0) {
        setImportMsg({ tone: "err", text: "Tidak ada field valid yang dapat diterapkan." });
        return;
      }
      const ts = Date.now();
      writeLastSaved(ts);
      setLastSavedAt(ts);
      setImportMsg({ tone: "ok", text: `Profil berhasil diimpor (${applied} field). Password tidak diubah.` });
    } catch {
      setImportMsg({ tone: "err", text: "Gagal membaca file JSON. Pastikan format benar." });
    }
  }

  function presetGpsDrone() {
    if (droneHasFix) {
      setWeatherUseManual(true);
      setWeatherLat(String(droneLat));
      setWeatherLon(String(droneLon));
    } else {
      setWeatherUseManual(false);
      setWeatherLat("");
      setWeatherLon("");
    }
  }
  function presetBandung() {
    setWeatherUseManual(true);
    setWeatherLat(String(DEFAULT_MAP_CENTER.lat));
    setWeatherLon(String(DEFAULT_MAP_CENTER.lon));
  }
  function presetJakarta() {
    setWeatherUseManual(true);
    setWeatherLat(String(JAKARTA.lat));
    setWeatherLon(String(JAKARTA.lon));
  }

  const backendBadge = backendOnline ? { cls: "is-ok", text: "ONLINE" } : { cls: "is-bad", text: "OFFLINE" };
  const mqttBadge = mqttConnected ? { cls: "is-ok", text: "TERHUBUNG" } : { cls: "is-bad", text: "TERPUTUS" };
  const wsBadge = wsActive ? { cls: "is-ok", text: "AKTIF" } : { cls: "is-neutral", text: "STANDBY" };
  const weatherBadge = weatherUseManual ? { cls: "is-warn", text: "MANUAL" } : { cls: "is-ok", text: "GPS DRONE" };

  const pingTone = ping.status === "ok" ? "ok" : ping.status === "error" ? "err" : ping.status === "loading" ? "load" : "idle";

  return (
    <CommandShell
      contextTitle="Pengaturan Sistem"
      contextSub={<>Konfigurasi Backend API, Kredensial MQTT &amp; Lokasi BMKG &middot; Penyimpanan Lokal</>}
      mainClassName="command-main--settings"
    >
      <div className="settings-ops">

        <section className="settings-status-strip" aria-label="Status koneksi real-time">
          <article className="settings-card status-card">
            <div className="settings-card-head compact">
              <div className="s-head-left">
                <span className="s-head-icon"><Server size={14} /></span>
                <h2>Backend REST API</h2>
              </div>
              <span className={`s-badge ${backendBadge.cls}`}>&bull; {backendBadge.text}</span>
            </div>
            <div className="status-card-body">
              <div className="status-main">{backendOnline ? "Terhubung ke server" : "Tidak terhubung"}</div>
              <div className="status-sub" title={resolvedApiUrl}>{resolvedApiUrl}</div>
              <div className="status-meta">Ping: <strong className={`ping-${pingTone}`}>{ping.ms != null ? `${ping.ms} ms` : "--"}</strong></div>
            </div>
          </article>

          <article className="settings-card status-card">
            <div className="settings-card-head compact">
              <div className="s-head-left">
                <span className="s-head-icon"><Radio size={14} /></span>
                <h2>Broker MQTT TCP</h2>
              </div>
              <span className={`s-badge ${mqttBadge.cls}`}>&bull; {mqttBadge.text}</span>
            </div>
            <div className="status-card-body">
              <div className="status-main">{mqttConnected ? "Sesi broker aktif" : "Broker terputus"}</div>
              <div className="status-sub">{client ? `${client.info.host}:${client.info.port}` : "--"}</div>
              <div className="status-meta">Client: <strong>{client ? (client.info.connected ? "connected" : "disconnected") : "--"}</strong></div>
            </div>
          </article>

          <article className="settings-card status-card">
            <div className="settings-card-head compact">
              <div className="s-head-left">
                <span className="s-head-icon"><Wifi size={14} /></span>
                <h2>WebSocket &amp; Topik</h2>
              </div>
              <span className={`s-badge ${wsBadge.cls}`}>&bull; {wsBadge.text}</span>
            </div>
            <div className="status-card-body">
              <div className="status-main">WS port: <strong>{client ? client.info.ws_port : "--"}</strong></div>
              <div className="status-sub" title={client?.info?.base_topic || ""}>Base topic: {client?.info?.base_topic || "--"}</div>
              <div className="status-meta">Cmd: <strong>{client ? (client.info.commands_enabled ? "aktif" : "nonaktif") : "--"}</strong></div>
            </div>
          </article>

          <article className="settings-card status-card">
            <div className="settings-card-head compact">
              <div className="s-head-left">
                <span className="s-head-icon"><MapPin size={14} /></span>
                <h2>Sumber Lokasi Cuaca</h2>
              </div>
              <span className={`s-badge ${weatherBadge.cls}`}>&bull; {weatherBadge.text}</span>
            </div>
            <div className="status-card-body">
              <div className="status-main">{weatherUseManual ? "Koordinat manual" : "Mengikuti GPS drone"}</div>
              <div className="status-sub">{activeWeatherCoord}</div>
              <div className="status-meta">GPS drone: <strong>{droneHasFix ? "fix" : "--"}</strong></div>
            </div>
          </article>
        </section>

        <section className="settings-main-grid" aria-label="Konfigurasi dan cadangan">
          <article className="settings-card settings-card-left">
            <div className="settings-card-head">
              <div className="s-head-spacer" aria-hidden="true" />
              <h2>Konfigurasi Koneksi &amp; Kredensial</h2>
              <span className="s-badge is-ok">&bull; AKTIF</span>
            </div>

            <div className="settings-form">
              <div className="s-field">
                <label className="s-label" htmlFor="s-api">Alamat Backend API</label>
                <div className="s-input-row">
                  <input id="s-api" className="s-input" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} placeholder="http://localhost:8000" spellCheck={false} />
                  <button type="button" className="s-btn" onClick={() => void handlePing()} disabled={ping.status === "loading"}>
                    <RefreshCw size={13} className={ping.status === "loading" ? "spin" : ""} />
                    <span>{ping.status === "loading" ? "Menguji..." : "Tes Ping"}</span>
                  </button>
                </div>
                <div className={`s-hint ping-${pingTone}`}>
                  {ping.status === "idle" ? "Cek koneksi ke endpoint /mqtt backend." : <>{ping.message}{ping.ms != null ? ` (${ping.ms} ms)` : ""}</>}
                </div>
              </div>

              <div className="s-field">
                <label className="s-label" htmlFor="s-broker">Broker Host</label>
                <input id="s-broker" className="s-input" value={brokerHost} onChange={(e) => setBrokerHost(e.target.value)} placeholder="Kosongkan untuk pakai host dari API URL" spellCheck={false} />
                <div className="s-hint">Alamat server MQTT / broker (opsional, override host).</div>
              </div>

              <div className="s-grid-2">
                <div className="s-field">
                  <label className="s-label" htmlFor="s-user">Username MQTT</label>
                  <input id="s-user" className="s-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" />
                </div>
                <div className="s-field">
                  <label className="s-label" htmlFor="s-pass">Password MQTT</label>
                  <div className="s-input-password">
                    <input id="s-pass" className="s-input" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
                    <button type="button" className="s-icon-btn" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} title={showPassword ? "Sembunyikan" : "Tampilkan"}>
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="s-actions">
                <button type="button" className="s-btn" onClick={handleReset}>Reset Default</button>
                <button type="button" className="s-btn primary" onClick={handleSave}>
                  <Save size={14} />
                  <span>{saved ? "Tersimpan" : "Simpan Pengaturan"}</span>
                </button>
              </div>
              <div className="s-hint">Perubahan disimpan di browser perangkat ini (localStorage).</div>
            </div>
          </article>

          <article className="settings-card settings-card-right">
            <div className="settings-card-head">
              <div className="s-head-spacer" aria-hidden="true" />
              <h2>Lokasi Cuaca BMKG &amp; Cadangan Profil</h2>
              <span className="s-badge is-neutral">&bull; LOCALSTORAGE</span>
            </div>

            <div className="settings-form settings-form-right">
              <div className="s-subsection">
                <p className="s-subtitle">Lokasi Cuaca BMKG</p>

                <label className="s-toggle-row" htmlFor="s-manual">
                  <span className="s-toggle-copy">
                    <span className="s-toggle-label">Gunakan Koordinat Manual</span>
                    <span className="s-toggle-desc">Jika nonaktif, cuaca mengikuti posisi GPS drone.</span>
                  </span>
                  <span className="s-switch">
                    <input id="s-manual" type="checkbox" checked={weatherUseManual} onChange={(e) => setWeatherUseManual(e.target.checked)} />
                    <span className="s-switch-ui" aria-hidden="true" />
                  </span>
                </label>

                <div className="s-grid-2">
                  <div className="s-field">
                    <label className="s-label" htmlFor="s-lat">Latitude</label>
                    <input id="s-lat" className="s-input" type="number" step="any" inputMode="decimal" placeholder="-6.200000" value={weatherLat} onChange={(e) => setWeatherLat(e.target.value)} disabled={!weatherUseManual} />
                  </div>
                  <div className="s-field">
                    <label className="s-label" htmlFor="s-lon">Longitude</label>
                    <input id="s-lon" className="s-input" type="number" step="any" inputMode="decimal" placeholder="106.816666" value={weatherLon} onChange={(e) => setWeatherLon(e.target.value)} disabled={!weatherUseManual} />
                  </div>
                </div>
                {manualError ? <div className="s-hint err">{manualError}</div> : <div className="s-hint">Koordinat ini dipakai untuk prakiraan cuaca BMKG.</div>}

                <div className="s-preset-row">
                  <span className="s-preset-label">Preset:</span>
                  <button type="button" className="s-chip" onClick={presetGpsDrone}>GPS Drone</button>
                  <button type="button" className="s-chip" onClick={presetBandung}>Bandung</button>
                  <button type="button" className="s-chip" onClick={presetJakarta}>Jakarta</button>
                </div>
              </div>

              <div className="s-divider" />

              <div className="s-subsection">
                <p className="s-subtitle">Cadangan Profil &amp; Penyimpanan</p>
                <div className="s-storage-info">
                  <div className="s-storage-row"><span>Penyimpanan</span><strong>localStorage (browser)</strong></div>
                  <div className="s-storage-row"><span>Key</span><strong>drone-settings</strong></div>
                  <div className="s-storage-row"><span>Terakhir disimpan</span><strong>{fmtSaved(lastSavedAt)}</strong></div>
                </div>

                <div className="s-actions s-actions-split">
                  <button type="button" className="s-btn" onClick={handleExport}>
                    <Download size={14} />
                    <span>Ekspor JSON</span>
                  </button>
                  <button type="button" className="s-btn" onClick={() => fileRef.current?.click()}>
                    <Upload size={14} />
                    <span>Impor JSON</span>
                  </button>
                  <input ref={fileRef} type="file" accept="application/json,.json" className="s-file-input" onChange={(e) => void handleImportFile(e)} />
                </div>
                {importMsg ? <div className={`s-hint ${importMsg.tone === "ok" ? "ok" : "err"}`}>{importMsg.text}</div> : <div className="s-hint">Password tidak diekspor. Impor memvalidasi setiap field sebelum diterapkan.</div>}
              </div>
            </div>
          </article>
        </section>

      </div>
    </CommandShell>
  );
}
