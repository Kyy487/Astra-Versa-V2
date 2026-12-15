import type { ReactNode } from "react";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

const iconDashboard = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </svg>
);


const iconDrop = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 3c3.5 4.2 6 7.2 6 10.2A6 6 0 0 1 6 13.2C6 10.2 8.5 7.2 12 3z" />
  </svg>
);

const iconThruster = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="8" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </svg>
);

const iconBattery = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="7" width="18" height="12" rx="2" />
    <path d="M22 10h2a2 2 0 0 1 0 4h-2" />
    <path d="M6 12v.01" />
  </svg>
);


const iconWeather = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="8" cy="9" r="4" />
    <path d="M8 2v2M3.5 4.5 5 6M2 9h2M3.5 13.5 5 12" />
    <path d="M14 18h5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 9 12" />
    <path d="M13 21l-1 2M17 21l-1 2" />
  </svg>
);

const iconSettings = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.8 4.9 17 7M7 17l-2.1 2.1" />
  </svg>
);

const iconMapCam = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 3 3 5v13l6-2 6 2 6-2V3l-6 2-6-2Z" />
    <path d="M9 3v13M15 5v13" />
    <circle cx="15.5" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const operationsNav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: iconDashboard },
  { to: "/map", label: "Peta & Kamera", icon: iconMapCam },
  { to: "/drop", label: "Drop benih", icon: iconDrop },
  { to: "/thruster", label: "Tes thruster", icon: iconThruster },
];

export const systemNav: NavItem[] = [
  { to: "/battery", label: "Baterai", icon: iconBattery },
  { to: "/weather", label: "Cuaca", icon: iconWeather },
  { to: "/settings", label: "Pengaturan", icon: iconSettings },
];
