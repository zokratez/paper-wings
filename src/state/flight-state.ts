import { create } from "zustand";

export type FlightInput = {
  roll: number;
  pitch: number;
};

type FlightState = {
  launched: boolean;
  launchToken: number;
  input: FlightInput;
  distance: number;
  flightTime: number;
  thermal: string | null;
  launch: () => void;
  reset: () => void;
  setInput: (input: FlightInput) => void;
  setTelemetry: (telemetry: Pick<FlightState, "distance" | "flightTime" | "thermal">) => void;
};

export const useFlightState = create<FlightState>((set) => ({
  launched: false,
  launchToken: 0,
  input: { roll: 0, pitch: 0 },
  distance: 0,
  flightTime: 0,
  thermal: null,
  launch: () =>
    set((state) => ({
      launched: true,
      launchToken: state.launchToken + 1,
      input: { roll: 0, pitch: 0 },
      distance: 0,
      flightTime: 0,
      thermal: null,
    })),
  reset: () =>
    set({
      launched: false,
      input: { roll: 0, pitch: 0 },
      distance: 0,
      flightTime: 0,
      thermal: null,
    }),
  setInput: (input) => set({ input }),
  setTelemetry: (telemetry) => set(telemetry),
}));
