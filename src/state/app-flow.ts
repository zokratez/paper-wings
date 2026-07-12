import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

import { badgeFor, PLANES, ProgressRecord, REGIONS } from "@/content/catalog";

type Screen =
  | "intro"
  | "hub"
  | "planeSelect"
  | "foldCards"
  | "regionSelect"
  | "flight"
  | "summary"
  | "progress"
  | "settings";

type ProgressMap = Record<string, ProgressRecord>;

type AppFlowState = {
  hydrated: boolean;
  hasSeenIntro: boolean;
  screen: Screen;
  selectedPlaneId: string;
  selectedRegionId: string;
  lastFlight: { distance: number; time: number } | null;
  progress: ProgressMap;
  hydrate: () => Promise<void>;
  showIntro: () => void;
  finishIntro: () => Promise<void>;
  skipIntro: () => Promise<void>;
  go: (screen: Screen) => void;
  selectPlane: (planeId: string) => void;
  selectRegion: (regionId: string) => void;
  recordFlight: (result: { distance: number; time: number }) => Promise<void>;
  resetIntroForReplay: () => void;
};

const HAS_SEEN_INTRO_KEY = "paper-wings:hasSeenIntro";
const PROGRESS_KEY = "paper-wings:progress";

function progressKey(planeId: string, regionId: string) {
  return `${planeId}:${regionId}`;
}

function makeInitialProgress(): ProgressMap {
  const entries: ProgressMap = {};
  PLANES.forEach((plane) => {
    REGIONS.forEach((region) => {
      entries[progressKey(plane.id, region.id)] = {
        bestDistance: 0,
        bestTime: 0,
        badge: "none",
      };
    });
  });
  return entries;
}

export const useAppFlow = create<AppFlowState>((set, get) => ({
  hydrated: false,
  hasSeenIntro: false,
  screen: "intro",
  selectedPlaneId: PLANES[0].id,
  selectedRegionId: REGIONS[0].id,
  lastFlight: null,
  progress: makeInitialProgress(),
  hydrate: async () => {
    const [introValue, progressValue] = await Promise.all([
      AsyncStorage.getItem(HAS_SEEN_INTRO_KEY),
      AsyncStorage.getItem(PROGRESS_KEY),
    ]);
    const hasSeenIntro = introValue === "true";
    const savedProgress = progressValue ? JSON.parse(progressValue) : {};
    set({
      hydrated: true,
      hasSeenIntro,
      screen: hasSeenIntro ? "hub" : "intro",
      progress: { ...makeInitialProgress(), ...savedProgress },
    });
  },
  showIntro: () => set({ screen: "intro" }),
  finishIntro: async () => {
    await AsyncStorage.setItem(HAS_SEEN_INTRO_KEY, "true");
    set({ hasSeenIntro: true, screen: "planeSelect" });
  },
  skipIntro: async () => {
    await AsyncStorage.setItem(HAS_SEEN_INTRO_KEY, "true");
    set({ hasSeenIntro: true, screen: "hub" });
  },
  go: (screen) => set({ screen }),
  selectPlane: (selectedPlaneId) => set({ selectedPlaneId }),
  selectRegion: (selectedRegionId) => set({ selectedRegionId }),
  recordFlight: async ({ distance, time }) => {
    const key = progressKey(get().selectedPlaneId, get().selectedRegionId);
    const previous = get().progress[key] ?? {
      bestDistance: 0,
      bestTime: 0,
      badge: "none" as const,
    };
    const next: ProgressRecord = {
      bestDistance: Math.max(previous.bestDistance, distance),
      bestTime: Math.max(previous.bestTime, time),
      badge: badgeFor(Math.max(previous.bestDistance, distance)),
    };
    const progress = { ...get().progress, [key]: next };
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    set({ lastFlight: { distance, time }, progress, screen: "summary" });
  },
  resetIntroForReplay: () => set({ screen: "intro" }),
}));

export function getProgressKey(planeId: string, regionId: string) {
  return progressKey(planeId, regionId);
}
