import type { ReactNode } from "react";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

const iconOverview = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
);

const iconMapCam = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4 3.5 6.2v13.6L9 17.6l6 2.2 5.5-2.2V4L15 6.2 9 4Z" />
    <path d="M9 4v13.6M15 6.2v13.6" />
  </svg>
);

const iconSeeder = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="7" cy="17" r="2.2" />
    <circle cx="17" cy="7" r="2.2" />
    <circle cx="16.5" cy="16.5" r="2" />
    <path d="M8.7 15.3 15.3 8.7" />
    <path d="M9.2 17h5.3" />
  </svg>
);

const iconThruster = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 2.5 5 13.5h6l-1 8 9-11h-6l0-8Z" />
  </svg>
);

const iconBattery = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="7" width="16.5" height="10" rx="2" />
    <path d="M21.5 10v4" />
    <path d="M6.5 10.5v3M10.5 10.5v3" />
  </svg>
);

const iconWeather = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7.5 18h9.2a4.3 4.3 0 0 0 .8-8.5A5.8 5.8 0 0 0 6.3 11 3.6 3.6 0 0 0 7.5 18Z" />
  </svg>
);

const iconSettings = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
  </svg>
);

const iconExit = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
);

export const primaryRailNav: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: iconOverview },
  { to: "/map", label: "Peta & Kamera", icon: iconMapCam },
  { to: "/drop", label: "Penaburan Benih", icon: iconSeeder },
  { to: "/thruster", label: "Tes Thruster", icon: iconThruster },
  { to: "/battery", label: "Baterai & Daya", icon: iconBattery },
  { to: "/weather", label: "Cuaca & Meteorologi", icon: iconWeather },
];

export const settingsNavItem: NavItem = {
  to: "/settings",
  label: "Pengaturan",
  icon: iconSettings,
};

export const exitNavItem: NavItem = {
  to: "/",
  label: "Keluar ke Beranda",
  icon: iconExit,
};

// Backwards-compatible exports for legacy consumers
export const operationsNav: NavItem[] = primaryRailNav.slice(0, 4);
export const systemNav: NavItem[] = [...primaryRailNav.slice(4), settingsNavItem];
