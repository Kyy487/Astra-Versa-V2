export interface ActDefinition {
  index: number;
  code: string;
  shortLabel: string;
  title: string;
  sector: string;
  missionStatus: string;
  start: number;
  end: number;
  jumpProgress: number;
  summary: string;
  detailLine: string;
}

export interface DroneHotspot {
  id: 'frame' | 'fc' | 'payload' | 'telemetry';
  num: '01' | '02' | '03' | '04';
  code: string;
  name: string;
  subsystem: string;
  summary: string;
  specs: string[];
  position: [number, number, number];
}

export interface MissionWaypoint {
  id: string;
  code: 'WP-01' | 'WP-02' | 'WP-03';
  label: string;
  phase: string;
  altitudeLabel: string;
  action: string;
  localOffset: [number, number, number];
}

export interface TeamMember {
  id: string;
  callsign: string;
  name: string;
  role: string;
  division: string;
  cohort: string;
  initials: string;
  lead?: boolean;
  responsibility: string;
  focusModules: string[];
  contactNote: string;
}

export const ACTS: ActDefinition[] = [
  {
    index: 0,
    code: '01',
    shortLabel: 'Kampus Itenas',
    title: 'Astra Versa: Divisi Drone Rakitan Itenas Bandung',
    sector: 'SEKTOR PH. H. MUSTOFA / KOMPLEKS ITENAS',
    missionStatus: 'TARGET LOCKED',
    start: 0.0,
    end: 0.2,
    jumpProgress: 0.0,
    summary:
      'Unit pengembangan pesawat tanpa awak (UAV) rakitan di bawah naungan Lab I-Will, Institut Teknologi Nasional Bandung. Dirancang untuk riset navigasi waypoint, pemetaan udara, dan dukungan misi lapangan.',
    detailLine: 'KORIDOR RECON: JL. PH. H. MUSTOFA -> KOMPLEKS KAMPUS ITENAS',
  },
  {
    index: 1,
    code: '02',
    shortLabel: 'Lab I-Will',
    title: 'Markas Riset Lab I-Will',
    sector: 'WAY/120624409 / GEDUNG SISTEM INFORMATIKA',
    missionStatus: 'SCANNING',
    start: 0.2,
    end: 0.38,
    jumpProgress: 0.26,
    summary:
      'Seluruh perakitan airframe, kalibrasi avionik, integrasi firmware autopilot, hingga simulasi waypoint dikerjakan di Innovative Working-space Integrated Living Laboratory, Gedung Sistem Informatika Itenas.',
    detailLine: 'OBJEK TERKUNCI: WAY/120624409 (4 LANTAI, RADAR SCAN AKTIF)',
  },
  {
    index: 2,
    code: '03',
    shortLabel: 'Divisi Drone',
    title: 'Arsitektur Quadcopter Rakitan',
    sector: 'BLUEPRINT MODE / INSPEKSI SUBSISTEM',
    missionStatus: 'SYSTEM INSPECT',
    start: 0.38,
    end: 0.58,
    jumpProgress: 0.48,
    summary:
      'Rangka modular berbasis geometri X-frame yang memungkinkan pergantian cepat antara muatan kamera pemetaan dan mekanisme pelepas benih reboisasi. Pilih salah satu dari 4 titik subsistem untuk melihat perannya.',
    detailLine: 'INTERAKTIF: KLIK PIN 01-04 PADA MODEL 3D ATAU PANEL',
  },
  {
    index: 3,
    code: '04',
    shortLabel: 'Misi Waypoint',
    title: 'Misi Waypoint Koridor Kampus Itenas',
    sector: 'KORIDOR KAMPUS / WP-01 -> WP-03 LAPBAS',
    missionStatus: 'WP-01 | INFORMATIKA',
    start: 0.58,
    end: 0.8,
    jumpProgress: 0.58,
    summary:
      'Uji terbang navigasi waypoint melintasi koridor Gedung Informatika, Teknik Mesin, UPT Perpustakaan, Student Center, hingga hover stabil di Lapangan Basket.',
    detailLine: 'KORIDOR TERBANG: INFORMATIKA -> MESIN -> PERPUSTAKAAN -> LAPBAS',
  },
  {
    index: 4,
    code: '05',
    shortLabel: 'Tim Astra Versa',
    title: 'Personel & Pembagian Subsistem',
    sector: 'STANDBY ORBIT / DIREKTORI TIM',
    missionStatus: 'STANDBY ORBIT',
    start: 0.8,
    end: 1.0,
    jumpProgress: 0.9,
    summary:
      'Struktur lintas disiplin yang menyatukan perancangan mekanik, elektronika terbang, telemetri ground control, dan operasi lapangan. Klik kartu personel untuk melihat detail peran.',
    detailLine: 'DIREKTORI SUBSISTEM DIVISI DRONE ASTRA VERSA',
  },
];

export const DRONE_HOTSPOTS: DroneHotspot[] = [
  {
    id: 'frame',
    num: '01',
    code: 'HS-01',
    name: 'Airframe X-Carbon',
    subsystem: 'Struktur & Propulsi',
    summary:
      'Lengan X-quad simetris ramping dengan pelat tengah ganda peredam getaran dan empat dudukan motor brushless untuk stabilitas muatan.',
    specs: [
      'Geometri X-quad modular untuk keseimbangan pitch dan roll',
      'Landing skid lebar guna melindungi ruang payload bawah',
      'Jalur kabel ESC terintegrasi sepanjang lengan karbon',
    ],
    position: [5.5, 0.65, 5.5],
  },
  {
    id: 'fc',
    num: '02',
    code: 'HS-02',
    name: 'Flight Controller Stack',
    subsystem: 'Avionik & Kendali Waypoint',
    summary:
      'Pusat kendali penerbangan yang memproses data IMU, barometer, dan kompas untuk menjaga sikap terbang serta menjalankan navigasi waypoint.',
    specs: [
      'Dudukan anti-vibrasi di pusat gravitasi airframe',
      'Integrasi sensor ketinggian dan estimasi posisi GNSS',
      'Failsafe pulang otomatis ke titik luncur (Return-to-Home)',
    ],
    position: [0.3, 1.55, 0.25],
  },
  {
    id: 'payload',
    num: '03',
    code: 'HS-03',
    name: 'Payload & Seed Dropper',
    subsystem: 'Muatan Misi',
    summary:
      'Kompartemen perut modular dengan modul rotary seed dropper berbasis servo untuk pelepasan benih reboisasi atau kamera nadir pemetaan.',
    specs: [
      'Mekanisme rilis rotari terkendali dari pemicu titik waypoint',
      'Bracket lepas-cepat untuk pergantian modul lapangan',
      'Posisi seimbang tepat di bawah sumbu pusat daya angkat',
    ],
    position: [0.2, -2.25, 0.3],
  },
  {
    id: 'telemetry',
    num: '04',
    code: 'HS-04',
    name: 'Telemetry & Data Link',
    subsystem: 'Komunikasi GCS',
    summary:
      'Tiang antena GNSS dan modul radio dua arah yang mengalirkan data ketinggian, arah, kecepatan, serta status baterai ke stasiun darat.',
    specs: [
      'Tiang pemisah magnetik untuk mengurangi interferensi kompas',
      'Pemantauan posisi real-time pada peta Ground Control Station',
      'Pembaruan parameter waypoint secara nirkabel saat operasi',
    ],
    position: [-2.1, 2.75, -2.1],
  },
];

export const MISSION_WAYPOINTS: MissionWaypoint[] = [
  {
    id: 'wp-1',
    code: 'WP-01',
    label: 'Gedung Informatika (Gedung 2)',
    phase: 'Launch & Exit',
    altitudeLabel: 'ALT 10 M',
    action: 'Lepas landas dari koridor markas riset menuju jalur uji navigasi waypoint.',
    localOffset: [74.5, 6.8, -1.5],
  },
  {
    id: 'wp-2',
    code: 'WP-02',
    label: 'Koridor Mesin, Perpustakaan & SC',
    phase: 'Main Corridor Run',
    altitudeLabel: 'ALT 14 M',
    action: 'Menyusuri koridor utama melewati Teknik Mesin, UPT Perpustakaan, dan Student Center.',
    localOffset: [57.8, 12.2, -31.0],
  },
  {
    id: 'wp-3',
    code: 'WP-03',
    label: 'Lapangan Basket (Lapbas)',
    phase: 'Target Hover',
    altitudeLabel: 'ALT 08 M',
    action: 'Target area terkunci; drone memasuki mode hover stabil dan pemindaian area.',
    localOffset: [-136.7, 8.0, -80.4],
  },
];

/**
 * Structured Team Roster
 * ----------------------
 * Replace bracketed placeholder strings below with actual Astra Versa Lab I-Will team members.
 */
export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'av-01',
    callsign: 'AV-01',
    name: '[Nama Ketua Divisi]',
    role: 'Ketua Divisi & Mission Commander',
    division: 'Koordinasi Riset & Operasi',
    cohort: '[Prodi / Angkatan]',
    initials: 'KD',
    lead: true,
    responsibility:
      'Memimpin arah riset Divisi Drone Astra Versa di Lab I-Will, menyusun SOP keselamatan terbang, dan mengoordinasikan integrasi lintas subsistem.',
    focusModules: ['Arsitektur Misi', 'SOP Keselamatan Terbang', 'Koordinasi Lab I-Will'],
    contactNote: 'Lab I-Will, Institut Teknologi Nasional Bandung',
  },
  {
    id: 'av-02',
    callsign: 'AV-02',
    name: '[Nama Lead Avionics]',
    role: 'Lead Avionics & Flight Control',
    division: 'Sistem Kendali Waypoint',
    cohort: '[Prodi / Angkatan]',
    initials: 'AV',
    responsibility:
      'Menangani konfigurasi flight controller, tuning PID, kalibrasi sensor IMU/GNSS, dan pengujian sistem navigasi waypoint.',
    focusModules: ['Autopilot Tuning', 'Sensor Fusion', 'Navigasi Waypoint'],
    contactNote: 'Lab I-Will, Subdivisi Avionik & Kendali',
  },
  {
    id: 'av-03',
    callsign: 'AV-03',
    name: '[Nama Lead Airframe]',
    role: 'Lead Airframe & Propulsi',
    division: 'Mekanik & Struktur UAV',
    cohort: '[Prodi / Angkatan]',
    initials: 'AF',
    responsibility:
      'Merancang geometri rangka, analisis distribusi beban, pemilihan kombinasi motor-propeller, dan manufaktur komponen struktural.',
    focusModules: ['CAD Airframe', 'Analisis Thrust-to-Weight', 'Fabrikasi Struktur'],
    contactNote: 'Lab I-Will, Subdivisi Airframe & Propulsi',
  },
  {
    id: 'av-04',
    callsign: 'AV-04',
    name: '[Nama Lead Payload]',
    role: 'Lead Payload & Seed Dropper',
    division: 'Integrasi Muatan Misi',
    cohort: '[Prodi / Angkatan]',
    initials: 'PL',
    responsibility:
      'Mengembangkan mekanisme rotary seed dropper reboisasi, gimbal kamera pemetaan, dan kontrol aktuator berbasis pemicu waypoint.',
    focusModules: ['Rotary Seed Dropper', 'Akuisisi Pemetaan', 'Kontrol Aktuator'],
    contactNote: 'Lab I-Will, Subdivisi Muatan Misi',
  },
  {
    id: 'av-05',
    callsign: 'AV-05',
    name: '[Nama Lead Telemetri]',
    role: 'Lead Telemetry & Ground Control',
    division: 'Komunikasi & Visualisasi Data',
    cohort: '[Prodi / Angkatan]',
    initials: 'TM',
    responsibility:
      'Membangun tautan radio telemetri, pemantauan kesehatan baterai, pencatatan log penerbangan, dan antarmuka pemetaan darat.',
    focusModules: ['Radio Data Link', 'Ground Control Station', 'Flight Log Telemetry'],
    contactNote: 'Lab I-Will, Subdivisi Telemetri & GCS',
  },
  {
    id: 'av-06',
    callsign: 'AV-06',
    name: '[Nama Pilot & Uji Terbang]',
    role: 'Flight Test Pilot & Field Ops',
    division: 'Pengujian Lapangan',
    cohort: '[Prodi / Angkatan]',
    initials: 'FT',
    responsibility:
      'Menjalankan uji terbang manual dan eksekusi jalur waypoint, evaluasi performa di kondisi angin lapangan, serta inspeksi pra-terbang.',
    focusModules: ['Manual Override', 'Pre-Flight Checklist', 'Uji Jalur Waypoint'],
    contactNote: 'Lab I-Will, Subdivisi Operasi Lapangan',
  },
];
