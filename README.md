# Astra Versa V2 — Drone Command Center & 3D Mission Showcase

**Ground Control Station (GCS)** berbasis web & mobile serta **Landing Page 3D Interaktif** untuk UAV Quadcopter Penebar Benih Reboisasi **Astra Versa**, dikembangkan di **Lab I-Will (Innovative Working-space Integrated Living Laboratory), Institut Teknologi Nasional (ITENAS) Bandung**.

![Astra Versa 3D Landing Page — Kampus ITENAS Bandung](docs/screenshots/01-landing-3d.png)

---

## Video Showcase — Product Story Film (2 Menit · 1080p + Audio)

[![Astra Versa V2 — Product Story Showcase](docs/media/astra-versa-showcase.gif)](docs/media/astra-versa-full-2m.mp4)

> **Video lengkap 2 menit (`1920×1080 @ 30fps` · Narasi Voice-Over Bahasa Indonesia + BGM + SFX):**
> **[Tonton / Unduh `astra-versa-full-2m.mp4` (38 MB)](docs/media/astra-versa-full-2m.mp4)** · Dibangun menggunakan [Remotion](promo-video/)

| Waktu | Babak | Sorotan |
| :--- | :--- | :--- |
| `00:00 – 00:15` | **01 · Itenas Bandung** | Showcase 3D Kampus Orange Terakreditasi Unggul |
| `00:15 – 00:30` | **02 · Lab I-WILL** | Living Laboratory Informatika & pilar riset |
| `00:30 – 00:45` | **03 · The Problem** | Tantangan penaburan benih manual di medan luas |
| `00:45 – 01:00` | **04 · The Solution** | Reveal ekosistem terintegrasi **Astra Versa V2** |
| `01:00 – 01:30` | **05 · Web GCS Deep Dive** | Overview MAVLink, Dropper CH9, Power-Mesh 6S, & BMKG |
| `01:30 – 01:45` | **06 · Mobile & Arsitektur** | Flutter Companion App + alur Pixhawk → MQTT → FastAPI |
| `01:45 – 02:00` | **07 · Closing** | Lockup Astra Versa V2 × Lab I-WILL × ITENAS Bandung |

---

## Ringkasan Proyek

**Astra Versa V2** menyatukan pengalaman showcase 3D real-time dan sistem kendali operasi UAV dalam satu monorepo terpadu:

- **Landing Page 3D Interaktif (`/`):** Pengalaman *5-Act editorial scrollytelling* berbasis React Three Fiber, Three.js, GSAP ScrollTrigger, dan Lenis yang menampilkan kompleks Kampus ITENAS Bandung dari data GeoJSON, interior Lab I-Will, inspeksi subsistem Quadcopter 3D, simulasi misi waypoint, hingga direktori tim dengan tombol masuk langsung ke GCS (`BUKA GCS / DASHBOARD`).
- **Web Ground Control Station (`/dashboard` dkk.):** Konsol operasional bergaya *Aerospace Command Center* (palet ketat 90/8/2: pitch black `#050505`, permukaan `#0E0E10`, teks kontras tinggi `#F4F4F6`, aksen merah sinyal `#E61919`, tipografi `tabular-nums`, dan tata letak desktop *zero page-scroll*) yang tersambung real-time ke Pixhawk via FastAPI, MQTT WebSocket, MJPEG Camera Stream, dan prakiraan cuaca publik BMKG.
- **Mobile GCS (`mobile/`):** Aplikasi monitoring lapangan berbasis Flutter (Android, iOS, Web) yang berkomunikasi langsung dengan REST API backend.
- **Backend Telemetry & Actuation (`backend/`):** Server Python FastAPI yang menjembatani Pixhawk (MAVLink/MAVProxy), broker MQTT (TCP & WebSocket), kamera MJPEG, pencatatan riwayat penaburan benih, serta manajemen daya & uji thruster.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    PX[Pixhawk Autopilot<br/>MAVLink / MAVProxy<br/>UDP 14551] --> BE[Backend FastAPI<br/>Raspberry Pi / Local<br/>HTTP :8000 · WS /ws]
    CAM[Kamera UAV<br/>MJPEG Stream] --> BE
    BE <--> MQTT[MQTT Broker<br/>TCP :1883 · WS :9001]
    MQTT <--> WEB[Web GCS & Landing 3D<br/>React + Vite :5173]
    BE <--> WEB
    BE <--> MOB[Mobile App<br/>Flutter REST Client]
    BMKG[API Publik BMKG<br/>Prakiraan 3-Jam] --> WEB
    OM[Open-Meteo / BMKG] --> MOB
```

---

## Galeri Tampilan Antarmuka

Semua tangkapan layar diambil langsung dari build aplikasi pada viewport desktop `1440×900`.

### 1. Landing Page 3D — Kampus ITENAS & Lab I-Will (`/`)
Scrollytelling 5 babak (*Kampus Itenas → Lab I-Will → Inspeksi Divisi Drone → Misi Waypoint → Tim Astra Versa*) dengan kompas pita atas, telemetri kamera, dan akses langsung menuju dashboard GCS.

![Landing Page 3D](docs/screenshots/01-landing-3d.png)

---

### 2. Overview — Sistem Kontrol Utama (`/dashboard`)
Bento grid 3-kolom tanpa *page scroll* mencakup kontrol mode terbang (`AUTO MISSION`, `LOITER`, `LAND`), status & pemicu **Press-and-Hold 1.5s** dropper benih, riwayat drop terakhir, **Drone Blueprint Canvas Quad-X (`M1–M4`)**, Artificial Horizon IMU & Compass Tape, modul daya Powercell, peta live Leaflet, serta ringkasan cuaca BMKG Bandung.

![Overview GCS Dashboard](docs/screenshots/02-overview.png)

---

### 3. Peta & Kamera — Misi Penaburan Benih (`/map`)
Peta taktis *full-bleed* (toggle layer `SATELIT` / `DARK`) dengan panel HUD melayang (`MISSION DECK`, `LIVE KAMERA UAV` lengkap dengan overlay avionik, `ANALISIS & LOG RUTE`), tombol `CLEAN VIEW (H)` (shortcut keyboard **`H`**), ekspor misi, serta drop benih via klik tahan atau tombol **`Space`** 1,5 detik.

![Peta dan Kamera Taktis](docs/screenshots/03-map-camera.png)

---

### 4. Penaburan Benih — Panoramic Mission Control (`/drop`)
Instrumen rig hopper (`CH9 SERVO`, `THRUST SET`, `DURASI BUKA`, `STATUS ROTOR`), form isi ulang benih cepat (`+50 / +100 / +250`), peta lintasan penaburan live dengan penomoran urutan titik `DROP 01..N`, timeline *Drop Sequencer* + grafik/tabel distribusi sebaran, setelan parameter dropper, serta panel eksekusi dengan interlock keamanan dan tombol `STOP THRUSTER`.

![Penaburan Benih](docs/screenshots/04-drop-control.png)

---

### 5. Tes Thruster & Propulsi — Diagnostic Dyno-Deck (`/thruster`)
Konfigurasi target uji individu (`M1–M4`, `Seeder CH9`, atau `Semua Motor Berurutan`), batas aman thrust maksimum `30%`, durasi pengujian `0.1–10s`, *Sequential Test Timeline*, visualisasi *Hardware Rig* Quad-X + 4 *radial gauge* PWM, *Live Scope*, *ESC & Motor Health Matrix*, serta **Safety Gate wajib centang `PROPS LEPAS`** sebelum motor dapat diuji.

![Tes Thruster dan Propulsi](docs/screenshots/05-thruster-test.png)

---

### 6. Baterai & Daya — Spatial Power-Mesh (`/battery`)
Tata letak 2-kolom asimetris dengan panggung terbuka *3D Spatial Power-Mesh*, cincin ganda SOC + bar penuh `KONSUMSI SIKLUS`, auto-deteksi jumlah sel (`3S/4S/6S`) & validasi rentang aman tegangan per-sel (`3.30 V – 4.25 V`), osiloskop `MULTI-TRACE POWER SCOPE` (`BATERAI`, `TEGANGAN`, `ARUS` · `1m / 5m / 10m`), serta konfigurasi keamanan & riwayat siklus baterai.

![Baterai dan Daya](docs/screenshots/06-battery-power.png)

---

### 7. Cuaca & Meteorologi — Dual-Instrument CAD Rig & BMKG Matrix (`/weather`)
Kompas arah angin 360° presisi, visualisasi CAD stasiun cuaca dengan 5 *callout leader line* sensor dan garis aliran angin, bar bebanan angin terhadap batas aman `25 km/jam`, grafik tren 24 jam multi-trace (`SUHU`, `ANGIN`, `KELEMBAPAN`), kalkulasi otomatis **`JENDELA AMAN`** terbang, kontrol lokasi (`Muat Ulang` & `Atur Lokasi`), dan matriks interaktif prakiraan per 3-jam BMKG.

![Cuaca dan Meteorologi](docs/screenshots/07-weather-bmkg.png)

---

## Struktur Repositori

```text
landing-standalone/
├── web/                    # Aplikasi Web Utama: Landing Page 3D (/) + GCS Dashboard (/dashboard)
│   ├── public/             # Aset blueprint PNG, font lokal, GeoJSON ITENAS, model 3D (.glb)
│   └── src/
│       ├── api/            # Klien REST, MQTT WebSocket, dan proxy prakiraan BMKG
│       ├── components/     # Global Shell (Topbar, Slim Sidebar) + modul tiap halaman GCS
│       ├── hooks/          # useDroneStatus, useWeather, useDropHold, dll.
│       ├── landing3d/      # Integrasi Landing Page 3D 5-Babak (Tailwind v4 terisolasi)
│       ├── pages/          # Halaman operasional GCS & detail
│       ├── routes/         # Konfigurasi React Router (/ -> Landing3D, /dashboard -> GCS)
│       ├── store/          # Zustand stores (droneStore, settingsStore, flightLogStore)
│       └── styles/         # Design tokens & stylesheet modular per halaman
├── mobile/                 # Aplikasi Mobile GCS berbasis Flutter (Android / iOS / Web)
├── backend/                # Server Python FastAPI (MAVLink, MQTT, Kamera, Telemetry)
├── promo-video/            # Proyek video motion graphics showcase 2 menit (Remotion + Audio)
├── iot/                    # Skrip & kode perangkat keras / IoT
├── contracts/              # Kontrak data & skema komunikasi
└── docs/                   # Dokumentasi arsitektur, SOP keselamatan, media/ video, dan screenshots/
```

---

## Teknologi Utama

| Lapisan | Teknologi |
| :--- | :--- |
| **Web GCS (`web/`)** | React 18, TypeScript, Vite 8, React Router 6, Zustand, Leaflet (`react-leaflet`), MQTT.js, jsPDF, SheetJS (`xlsx`), Lucide Icons |
| **Landing Page 3D (`web/src/landing3d/`)** | Three.js, React Three Fiber, Drei, Postprocessing, GSAP ScrollTrigger, Lenis Smooth Scroll, Tailwind CSS v4 (terisolasi ke `.astra3d-root`) |
| **Mobile App (`mobile/`)** | Flutter, Dart, HTTP REST Client, Open-Meteo / BMKG Weather |
| **Backend (`backend/`)** | Python 3.12+, FastAPI, Uvicorn, Pydantic v2, PyMAVLink, Paho-MQTT, OpenCV (MJPEG) |
| **Promo Video (`promo-video/`)** | Remotion 4, React 19, TypeScript, Edge Neural TTS (`id-ID-ArdiNeural`), FFmpeg |

---

## Prasyarat

- **Node.js** `>= 20.x` & `npm`
- **Python** `3.12+` (untuk backend FastAPI)
- **Mosquitto MQTT Broker** (TCP `1883` + WebSocket `9001` untuk telemetri real-time web)
- **Flutter SDK** `>= 3.x` (jika menjalankan/membangun aplikasi mobile)

---

## Panduan Menjalankan Lokal

### 1. Jalankan Backend (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- Dokumentasi Swagger interaktif tersedia di `http://localhost:8000/docs`.
- Endpoint utama: `GET /status`, `WS /ws`, `GET /mqtt`, `GET /drops`, `POST /drop`, `POST /drop/config`, `POST /seed/load`, `POST /battery`, `POST /thruster/test`, `POST /thruster/stop`, `GET /video`.

### 2. Jalankan Website GCS & Landing Page 3D (`web/`)

```powershell
cd web
npm install
npm run dev
```

Buka browser di **`http://localhost:5173`**:
- **`/`** → Landing Page 3D Astra Versa (klik **`BUKA GCS / DASHBOARD →`** untuk masuk konsol).
- **`/dashboard`** → Overview Sistem Kontrol Utama (klik ikon **Keluar** di pojok kiri bawah sidebar untuk kembali ke `/`).
- Proxy Vite otomatis meneruskan `/bmkg-geo` dan `/bmkg-api` ke layanan publik BMKG agar bebas CORS.

**Verifikasi kode frontend (`web/`):**

```powershell
npm run typecheck
npm run lint
npm run build
```

### 3. Jalankan Aplikasi Mobile (`mobile/`)

```powershell
cd mobile
flutter pub get
flutter run
```

> [!TIP]
> **Koneksi Mobile ke Backend Lokal:**
> - **Backend FastAPI berjalan di port `8000`**. Pastikan alamat server pada menu **Setelan** di aplikasi mobile mengarah ke port `:8000`:
>   - **Flutter Web / Desktop (PC sama):** `http://127.0.0.1:8000`
>   - **Android Emulator:** `http://10.0.2.2:8000`
>   - **HP Android Fisik (Wi-Fi):** `http://<IP-LAN-PC>:8000`
>   - **HP Android Fisik (Kabel USB):** Jalankan `adb reverse tcp:8000 tcp:8000` di PC lalu gunakan `http://127.0.0.1:8000`.
> - Untuk uji tampilan tanpa backend, aktifkan **Setelan → Mode data dummy** atau jalankan `flutter run --dart-define=DCC_DUMMY=true`.

---

## Ringkasan Port & Shortcut Operasi

### Port Jaringan

| Layanan | Port Default | Keterangan |
| :--- | :--- | :--- |
| **Web Dev Server (Vite)** | `5173` | Landing Page 3D (`/`) & Web GCS (`/dashboard`) |
| **Backend REST & WebSocket** | `8000` | FastAPI (`GET /status`, `WS /ws`, `GET /video`, dll.) |
| **MQTT Broker (TCP)** | `1883` | Koneksi backend ↔ broker Mosquitto |
| **MQTT Broker (WebSocket)** | `9001` | Koneksi langsung browser (`mqtt.js`) ↔ broker |
| **MAVLink / MAVProxy** | `14551` (UDP) | Telemetri & perintah Pixhawk |

### Shortcut & Safety Interlock Web GCS

- **`[STOP DARURAT]`** di Topbar: Mengirim perintah `thruster-stop` segera dari halaman mana pun.
- **Tahan `Space` 1,5 detik** (atau tahan tombol merah): Memicu eksekusi drop benih pada halaman Peta & Kamera dan Penaburan Benih (otomatis nonaktif saat mengetik di kolom input atau saat backend offline).
- **Tekan `H`** di halaman Peta & Kamera: Mengaktifkan/mematikan **`CLEAN VIEW`** (sembunyikan seluruh panel HUD di atas peta).
- **`PROPS LEPAS` Safety Gate** di halaman Tes Thruster: Eksekusi uji motor dikunci keras hingga backend online **dan** operator mencentang konfirmasi baling-baling sudah dilepas (batas maksimum thrust `30%`).

---

## Dokumentasi Lengkap (`docs/`)

- [Arsitektur Sistem](docs/architecture.md)
- [Kontrak API REST](docs/api-contract.md)
- [Protokol WebSocket](docs/websocket-protocol.md)
- [Setup MAVLink & MAVProxy](docs/mavlink-mavproxy.md)
- [Panduan Setup Raspberry Pi](docs/raspi-setup.md)
- [Wiring Perangkat Keras](docs/hardware-wiring.md)
- [Kalkulasi Baterai & Daya](docs/battery-calculation.md)
- [Checklist Keselamatan Terbang](docs/flight-safety-checklist.md)
- [Prosedur Pengujian Thruster](docs/thruster-test-procedure.md)
- [Desain Web GCS](docs/web-design.md) & [Mode Detail](docs/web-detail-mode.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Alur Kerja Git](docs/git-workflow.md)

---

> [!WARNING]
> **Keselamatan Operasi UAV:** Selalu lepaskan seluruh baling-baling (*propeller*) sebelum melakukan uji thruster/servo di meja kerja, periksa tegangan tiap sel baterai (`3.30 V – 4.25 V/sel`), dan verifikasi jendela cuaca aman (`< 25 km/jam`, tanpa hujan/petir) sebelum lepas landas.

---

**Astra Versa — Divisi Drone Rakitan · Lab I-Will, Institut Teknologi Nasional (ITENAS) Bandung**
