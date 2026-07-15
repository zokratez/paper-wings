import { create } from "zustand";

export type FlightInput = {
  roll: number;
  pitch: number;
};

type FlightState = {
  launched: boolean;
  paused: boolean;
  landed: boolean;
  launchToken: number;
  input: FlightInput;
  distance: number;
  flightTime: number;
  thermal: string | null;
  thermalCount: number;
  thermalChain: number;
  ringCount: number;
  collectedRingKeys: string[];
  ringBurst: { key: string; position: [number, number, number]; token: number } | null;
  position: [number, number, number];
  worldPosition: [number, number, number];
  nextRingDistance: number | null;
  nextRingAngle: number;
  nextRingOffscreen: boolean;
  nearbyLandmark: { name: string; fact: string } | null;
  launch: () => void;
  reset: () => void;
  land: () => void;
  collectRing: (key: string, position: [number, number, number]) => void;
  togglePause: () => void;
  setInput: (input: FlightInput) => void;
  setTelemetry: (telemetry: Pick<FlightState, "distance" | "flightTime" | "thermal">) => void;
  setGuidance: (guidance: Pick<FlightState, "nextRingDistance" | "nextRingAngle" | "nextRingOffscreen">) => void;
  setPosition: (position: [number, number, number]) => void;
  setWorldPosition: (position: [number, number, number]) => void;
  setNearbyLandmark: (landmark: { name: string; fact: string } | null) => void;
};

export const useFlightState = create<FlightState>((set) => ({
  launched: false,
  paused: false,
  landed: false,
  launchToken: 0,
  input: { roll: 0, pitch: 0 },
  distance: 0,
  flightTime: 0,
  thermal: null,
  thermalCount: 0,
  thermalChain: 0,
  ringCount: 0,
  collectedRingKeys: [],
  ringBurst: null,
  position: [-1.7, 1.65, -3.8],
  worldPosition: [-1.7, 1.65, -3.8],
  nextRingDistance: null,
  nextRingAngle: 0,
  nextRingOffscreen: false,
  nearbyLandmark: null,
  launch: () =>
    set((state) => ({
      launched: true,
      paused: false,
      landed: false,
      launchToken: state.launchToken + 1,
      input: { roll: 0, pitch: 0 },
      distance: 0,
      flightTime: 0,
      thermal: null,
      thermalCount: 0,
      thermalChain: 0,
      ringCount: 0,
      collectedRingKeys: [],
      ringBurst: null,
      position: [-1.7, 1.65, -3.8],
      worldPosition: [-1.7, 1.65, -3.8],
      nextRingDistance: null,
      nextRingAngle: 0,
      nextRingOffscreen: false,
      nearbyLandmark: null,
    })),
  reset: () =>
    set({
      launched: false,
      paused: false,
      landed: false,
      input: { roll: 0, pitch: 0 },
      distance: 0,
      flightTime: 0,
      thermal: null,
      thermalCount: 0,
      thermalChain: 0,
      ringCount: 0,
      collectedRingKeys: [],
      ringBurst: null,
      position: [-1.7, 1.65, -3.8],
      worldPosition: [-1.7, 1.65, -3.8],
      nextRingDistance: null,
      nextRingAngle: 0,
      nextRingOffscreen: false,
      nearbyLandmark: null,
    }),
  land: () => set({ landed: true, launched: false, paused: false, input: { roll: 0, pitch: 0 } }),
  collectRing: (key, position) =>
    set((state) => {
      if (state.collectedRingKeys.includes(key)) {
        return state;
      }
      return {
        collectedRingKeys: [...state.collectedRingKeys, key],
        ringCount: state.ringCount + 1,
        ringBurst: { key, position, token: (state.ringBurst?.token ?? 0) + 1 },
      };
    }),
  setInput: (input) => set({ input }),
  setGuidance: (guidance) => set(guidance),
  setPosition: (position) => set({ position }),
  setWorldPosition: (worldPosition) => set({ worldPosition }),
  setNearbyLandmark: (nearbyLandmark) => set({ nearbyLandmark }),
  togglePause: () => set((state) => ({ paused: !state.paused })),
  setTelemetry: (telemetry) =>
    set((state) => {
      const enteredThermal = telemetry.thermal !== null && telemetry.thermal !== state.thermal;
      return {
        ...telemetry,
        thermalCount: state.thermalCount + (enteredThermal ? 1 : 0),
        thermalChain: state.thermalChain + (enteredThermal ? 1 : 0),
      };
    }),
}));
