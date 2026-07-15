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
  launch: () => void;
  reset: () => void;
  land: () => void;
  collectRing: (key: string, position: [number, number, number]) => void;
  togglePause: () => void;
  setInput: (input: FlightInput) => void;
  setTelemetry: (telemetry: Pick<FlightState, "distance" | "flightTime" | "thermal">) => void;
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
