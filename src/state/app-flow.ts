import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

import {
  badgeForTiers,
  CHALLENGE_GOALS,
  ChallengeTier,
  PLANES,
  ProgressRecord,
  REGIONS,
} from "@/content/catalog";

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
  selectedChallengeTier: ChallengeTier;
  completedFlightCount: number;
  lastFlight: {
    distance: number;
    time: number;
    rings: number;
    thermalChain: number;
    completedTier: boolean;
  } | null;
  progress: ProgressMap;
  hydrate: () => Promise<void>;
  showIntro: () => void;
  finishIntro: () => Promise<void>;
  skipIntro: () => Promise<void>;
  go: (screen: Screen) => void;
  selectPlane: (planeId: string) => void;
  selectRegion: (regionId: string) => void;
  selectChallengeTier: (tier: ChallengeTier) => void;
  recordFlight: (result: {
    distance: number;
    time: number;
    rings: number;
    thermalChain: number;
  }) => Promise<void>;
  resetIntroForReplay: () => void;
};

const HAS_SEEN_INTRO_KEY = "paper-wings:customer-flow-v3:hasSeenIntro";
const PROGRESS_KEY = "paper-wings:progress";
const FLIGHT_COUNT_KEY = "paper-wings:completedFlightCount";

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
        bestRings: 0,
        bestThermalChain: 0,
        completedTiers: [],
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
  selectedChallengeTier: "bronze",
  completedFlightCount: 0,
  lastFlight: null,
  progress: makeInitialProgress(),
  hydrate: async () => {
    const [introValue, progressValue, flightCountValue] = await Promise.all([
      AsyncStorage.getItem(HAS_SEEN_INTRO_KEY),
      AsyncStorage.getItem(PROGRESS_KEY),
      AsyncStorage.getItem(FLIGHT_COUNT_KEY),
    ]);
    const hasSeenIntro = introValue === "true";
    const savedProgress = progressValue ? JSON.parse(progressValue) : {};
    set({
      hydrated: true,
      hasSeenIntro,
      screen: hasSeenIntro ? "hub" : "intro",
      progress: { ...makeInitialProgress(), ...savedProgress },
      completedFlightCount: Number(flightCountValue ?? 0),
    });
  },
  showIntro: () => set({ screen: "intro" }),
  finishIntro: async () => {
    await AsyncStorage.setItem(HAS_SEEN_INTRO_KEY, "true");
    set({ hasSeenIntro: true, screen: "hub" });
  },
  skipIntro: async () => {
    await AsyncStorage.setItem(HAS_SEEN_INTRO_KEY, "true");
    set({ hasSeenIntro: true, screen: "hub" });
  },
  go: (screen) => set({ screen }),
  selectPlane: (selectedPlaneId) => set({ selectedPlaneId }),
  selectRegion: (selectedRegionId) => set({ selectedRegionId }),
  selectChallengeTier: (selectedChallengeTier) => set({ selectedChallengeTier }),
  recordFlight: async ({ distance, time, rings, thermalChain }) => {
    const key = progressKey(get().selectedPlaneId, get().selectedRegionId);
    const tier = get().selectedChallengeTier;
    const goals = CHALLENGE_GOALS[tier];
    const completedTier =
      distance >= goals.distance &&
      rings >= goals.rings &&
      thermalChain >= goals.thermalChain &&
      time <= goals.targetTime;
    const previous = get().progress[key] ?? {
      bestDistance: 0,
      bestTime: 0,
      bestRings: 0,
      bestThermalChain: 0,
      completedTiers: [],
      badge: "none" as const,
    };
    const completedTiers = completedTier
      ? Array.from(new Set([...(previous.completedTiers ?? []), tier]))
      : (previous.completedTiers ?? []);
    const next: ProgressRecord = {
      bestDistance: Math.max(previous.bestDistance, distance),
      bestTime: Math.max(previous.bestTime, time),
      bestRings: Math.max(previous.bestRings ?? 0, rings),
      bestThermalChain: Math.max(previous.bestThermalChain ?? 0, thermalChain),
      completedTiers,
      badge: badgeForTiers(completedTiers),
    };
    const progress = { ...get().progress, [key]: next };
    const completedFlightCount = get().completedFlightCount + 1;
    await Promise.all([
      AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)),
      AsyncStorage.setItem(FLIGHT_COUNT_KEY, String(completedFlightCount)),
    ]);
    set({
      lastFlight: { distance, time, rings, thermalChain, completedTier },
      progress,
      completedFlightCount,
      screen: "summary",
    });
  },
  resetIntroForReplay: () => set({ screen: "intro" }),
}));

export function getProgressKey(planeId: string, regionId: string) {
  return progressKey(planeId, regionId);
}
