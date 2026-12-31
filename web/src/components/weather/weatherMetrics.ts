import type { BmkgSlot } from "../../api/bmkg";
import { assessSlot, fmtSlotClock, fmtSlotDay, slotMs } from "../../utils/weather";

export type RiskLevel = "ok" | "warn" | "bad";

export const MAX_SAFE_WIND_KMH = 25;

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const CARDINAL_EN = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
const CARDINAL_ID_LONG = [
  "Utara",
  "Timur Laut",
  "Timur",
  "Tenggara",
  "Selatan",
  "Barat Daya",
  "Barat",
  "Barat Laut",
] as const;

const WD_CODE_TO_LONG: Record<string, string> = {
  N: "Utara",
  U: "Utara",
  NE: "Timur Laut",
  TL: "Timur Laut",
  E: "Timur",
  T: "Timur",
  SE: "Tenggara",
  TG: "Tenggara",
  S: "Selatan",
  SW: "Barat Daya",
  BD: "Barat Daya",
  W: "Barat",
  B: "Barat",
  NW: "Barat Laut",
  BL: "Barat Laut",
};

const WD_TO_EN: Record<string, string> = {
  U: "N",
  TL: "NE",
  T: "E",
  TG: "SE",
  S: "S",
  BD: "SW",
  B: "W",
  BL: "NW",
};

export function normalizeDeg(deg: number | null | undefined): number | null {
  if (deg == null || !Number.isFinite(deg)) return null;
  return ((Math.round(deg) % 360) + 360) % 360;
}

export function windCardinalEn(slot: BmkgSlot | null | undefined): string {
  const deg = normalizeDeg(slot?.wd_deg);
  if (deg != null) {
    return CARDINAL_EN[Math.round(deg / 45) % 8];
  }
  const raw = slot?.wd?.trim().toUpperCase();
  if (!raw) return "--";
  return WD_TO_EN[raw] ?? raw;
}

export function windCardinalLongId(slot: BmkgSlot | null | undefined): string {
  const deg = normalizeDeg(slot?.wd_deg);
  if (deg != null) {
    return CARDINAL_ID_LONG[Math.round(deg / 45) % 8];
  }
  const raw = slot?.wd?.trim().toUpperCase();
  if (!raw) return "--";
  return WD_CODE_TO_LONG[raw] ?? raw;
}

export function windLevel(ws: number | null | undefined): RiskLevel {
  if (ws == null || !Number.isFinite(ws)) return "ok";
  if (ws >= MAX_SAFE_WIND_KMH) return "bad";
  if (ws >= 15) return "warn";
  return "ok";
}

/**
 * Evaluates rain flight risk using numeric precipitation (tp), BMKG weather code,
 * and weather description so slots mentioning "Hujan" are never classified AMAN TERBANG.
 */
export function rainLevel(slot: BmkgSlot | null | undefined): RiskLevel {
  if (!slot) return "ok";
  const tp = slot.tp;
  const code = slot.weather;
  const desc = (slot.weather_desc ?? "").toLowerCase();

  // Heavy / moderate / thunderstorm rain -> TIDAK AMAN
  if (
    (typeof tp === "number" && Number.isFinite(tp) && tp >= 0.5) ||
    (typeof code === "number" && Number.isFinite(code) && code >= 63) ||
    desc.includes("hujan sedang") ||
    desc.includes("hujan lebat") ||
    desc.includes("hujan petir") ||
    desc.includes("badai")
  ) {
    return "bad";
  }

  // Light rain / drizzle / any generic "hujan" -> minimal WASPADA
  if (
    (typeof tp === "number" && Number.isFinite(tp) && tp > 0) ||
    (typeof code === "number" && Number.isFinite(code) && code >= 51) ||
    desc.includes("hujan") ||
    desc.includes("gerimis")
  ) {
    return "warn";
  }

  return "ok";
}

/**
 * Formats rainfall readout cleanly when BMKG omits numeric tp on dry slots.
 */
export function rainDisplayValue(slot: BmkgSlot | null | undefined): string {
  if (!slot) return "-- mm";
  if (typeof slot.tp === "number" && Number.isFinite(slot.tp)) {
    return `${slot.tp.toFixed(1)} mm`;
  }
  const level = rainLevel(slot);
  return level === "ok" ? "0.0 mm" : "-- mm";
}

export function thunderLevel(slot: BmkgSlot | null | undefined): RiskLevel {
  const code = slot?.weather;
  const desc = (slot?.weather_desc ?? "").toLowerCase();
  if ((code != null && Number.isFinite(code) && code >= 95) || desc.includes("petir")) {
    return "bad";
  }
  return "ok";
}

export function humidityLevel(hu: number | null | undefined): RiskLevel {
  if (hu == null || !Number.isFinite(hu)) return "ok";
  if (hu >= 95) return "bad";
  if (hu >= 90) return "warn";
  return "ok";
}

export function overallLevel(slot: BmkgSlot | null | undefined): RiskLevel {
  if (!slot) return "ok";
  const levels: RiskLevel[] = [
    windLevel(slot.ws),
    rainLevel(slot),
    thunderLevel(slot),
    humidityLevel(slot.hu),
  ];
  if (levels.includes("bad")) return "bad";
  if (levels.includes("warn")) return "warn";
  return assessSlot(slot).level;
}

export function riskLabelShort(level: RiskLevel): string {
  if (level === "bad") return "BAHAYA";
  if (level === "warn") return "WASPADA";
  return "AMAN";
}

export function riskLabelFlight(level: RiskLevel): string {
  if (level === "bad") return "TIDAK AMAN";
  if (level === "warn") return "WASPADA";
  return "AMAN TERBANG";
}

export function thunderLabel(slot: BmkgSlot | null | undefined): string {
  if (!slot) return "--";
  if (thunderLevel(slot) === "bad") return "TERDETEKSI";
  return "NIHIL";
}

export function humidityStateNote(hu: number | null | undefined): string {
  if (hu == null || !Number.isFinite(hu)) return "";
  if (hu >= 95) return "Bahaya";
  if (hu >= 90) return "Waspada";
  if (hu >= 75) return "Lembap";
  return "Normal";
}

function fmtWibClockAndDay(ms: number): { clock: string; day: string } {
  const wib = new Date(ms + WIB_OFFSET_MS);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    clock: `${p(wib.getUTCHours())}:${p(wib.getUTCMinutes())}`,
    day: `${p(wib.getUTCDate())}/${p(wib.getUTCMonth() + 1)}`,
  };
}

/**
 * Finds the longest contiguous safe flight window (level === "ok") across all BMKG slots.
 * Formats same-day and cross-midnight date spans cleanly without ambiguous "00:00 - 00:00".
 */
export function findLongestSafeWindow(slots: BmkgSlot[]): {
  found: boolean;
  text: string;
} {
  if (slots.length === 0) {
    return { found: false, text: "MENUNGGU DATA PRAKIRAAN BMKG" };
  }

  let bestStart = -1;
  let bestEnd = -1;
  let curStart = -1;

  for (let i = 0; i < slots.length; i += 1) {
    const safe = overallLevel(slots[i]) === "ok";
    if (safe) {
      if (curStart === -1) curStart = i;
      const curLen = i - curStart + 1;
      const bestLen = bestStart === -1 ? 0 : bestEnd - bestStart + 1;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestEnd = i;
      }
    } else {
      curStart = -1;
    }
  }

  if (bestStart === -1 || bestEnd === -1) {
    return { found: false, text: "TIDAK ADA JENDELA AMAN TERDETEKSI" };
  }

  const startSlot = slots[bestStart];
  const endSlot = slots[bestEnd];
  const startClock = fmtSlotClock(startSlot);
  const startDay = fmtSlotDay(startSlot);

  const endMs = slotMs(endSlot);
  const endParts = Number.isFinite(endMs)
    ? fmtWibClockAndDay(endMs + 3 * 60 * 60 * 1000)
    : { clock: fmtSlotClock(endSlot), day: fmtSlotDay(endSlot) };

  const cond = (startSlot.weather_desc ?? endSlot.weather_desc ?? "KONDISI AMAN").toUpperCase();

  if (startDay === endParts.day) {
    return {
      found: true,
      text: `${startClock} - ${endParts.clock} WIB (${startDay}) · ${cond}`,
    };
  }

  return {
    found: true,
    text: `${startClock} (${startDay}) - ${endParts.clock} (${endParts.day}) WIB · ${cond}`,
  };
}
