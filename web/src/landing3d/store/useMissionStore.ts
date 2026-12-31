import { create } from 'zustand';
import { ACTS, type DroneHotspot } from '../data/content';
import { ORIGIN_LAT, ORIGIN_LON } from '../utils/geojsonToThree';
import type { Act4FlightRoute } from '../utils/act4FlightRoute';
import { playStageBlip } from '../utils/tacticalAudio';

export interface TelemetryData {
  alt: number;
  hdg: number;
  spd: number;
  lat: number;
  lon: number;
  status: string;
}

export type MapLoadState = 'loading' | 'ready' | 'error';

interface MissionState {
  scrollProgress: number;
  activeAct: number;
  telemetry: TelemetryData;
  selectedHotspotId: DroneHotspot['id'];
  selectedMemberId: string | null;
  mapLoadState: MapLoadState;
  mapError: string | null;
  mapRetryToken: number;
  canvasCreated: boolean;
  firstFrameReady: boolean;
  splashActive: boolean;
  labCenter: [number, number, number];
  act4Route: Act4FlightRoute | null;
  jumpHandler: ((actIndex: number) => void) | null;

  setScrollProgress: (progress: number) => void;
  setTelemetry: (next: TelemetryData) => void;
  setSelectedHotspotId: (id: DroneHotspot['id']) => void;
  setSelectedMemberId: (id: string | null) => void;
  setMapLoadState: (state: MapLoadState, error?: string | null) => void;
  retryMapLoad: () => void;
  setCanvasCreated: (ready: boolean) => void;
  setFirstFrameReady: (ready: boolean) => void;
  setSplashActive: (active: boolean) => void;
  setLabCenter: (center: [number, number, number]) => void;
  setAct4Route: (route: Act4FlightRoute | null) => void;
  registerJumpHandler: (fn: ((actIndex: number) => void) | null) => void;
  jumpToAct: (actIndex: number) => void;
}

export function resolveActIndex(progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = ACTS.length - 1; i >= 0; i -= 1) {
    if (clamped >= ACTS[i].start) {
      return i;
    }
  }
  return 0;
}

export const useMissionStore = create<MissionState>((set, get) => ({
  scrollProgress: 0,
  activeAct: 0,
  telemetry: {
    alt: 154,
    hdg: 49,
    spd: 0,
    lat: ORIGIN_LAT,
    lon: ORIGIN_LON,
    status: ACTS[0].missionStatus,
  },
  selectedHotspotId: 'frame',
  selectedMemberId: null,
  mapLoadState: 'loading',
  mapError: null,
  mapRetryToken: 0,
  canvasCreated: false,
  firstFrameReady: false,
  splashActive: true,
  labCenter: [91.7, 7.6, 5.9],
  act4Route: null,
  jumpHandler: null,

  setScrollProgress: (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const nextAct = resolveActIndex(clamped);
    const prev = get();
    if (Math.abs(prev.scrollProgress - clamped) < 0.0002 && prev.activeAct === nextAct) {
      return;
    }
    if (prev.activeAct !== nextAct) {
      playStageBlip();
    }
    set({
      scrollProgress: clamped,
      activeAct: nextAct,
    });
  },

  setTelemetry: (next) => {
    const prev = get().telemetry;
    if (
      prev.alt === next.alt &&
      prev.hdg === next.hdg &&
      prev.spd === next.spd &&
      prev.status === next.status &&
      Math.abs(prev.lat - next.lat) < 0.00001 &&
      Math.abs(prev.lon - next.lon) < 0.00001
    ) {
      return;
    }
    set({ telemetry: next });
  },

  setSelectedHotspotId: (id) => set({ selectedHotspotId: id }),
  setSelectedMemberId: (id) => set({ selectedMemberId: id }),

  setMapLoadState: (state, error = null) =>
    set({
      mapLoadState: state,
      mapError: error,
    }),

  retryMapLoad: () =>
    set((s) => ({
      mapLoadState: 'loading',
      mapError: null,
      firstFrameReady: false,
      mapRetryToken: s.mapRetryToken + 1,
    })),

  setCanvasCreated: (ready) => set({ canvasCreated: ready }),
  setFirstFrameReady: (ready) => set({ firstFrameReady: ready }),
  setSplashActive: (active) => set({ splashActive: active }),
  setLabCenter: (center) => set({ labCenter: center }),
  setAct4Route: (route) => set({ act4Route: route }),
  registerJumpHandler: (fn) => set({ jumpHandler: fn }),
  jumpToAct: (actIndex) => {
    const handler = get().jumpHandler;
    if (handler) handler(actIndex);
  },
}));
