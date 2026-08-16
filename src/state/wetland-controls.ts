import { create } from "zustand";

export type ReflectionMode = "A" | "B";
export type WeatherState = "clear" | "overcast" | "rain";

export const GOLDEN_HOUR_SUN_T = 0.72;

type WetlandControls = {
  mode: ReflectionMode;
  weather: WeatherState;
  sunOverride: number | null;
  useDeviceClock: boolean;
  setMode: (mode: ReflectionMode) => void;
  setWeather: (weather: WeatherState) => void;
  setSunOverride: (sunT: number | null) => void;
  setUseDeviceClock: (enabled: boolean) => void;
};

export const useWetlandControls = create<WetlandControls>((set) => ({
  mode: "A",
  weather: "clear",
  sunOverride: GOLDEN_HOUR_SUN_T,
  useDeviceClock: false,
  setMode: (mode) => set({ mode }),
  setWeather: (weather) => set({ weather }),
  setSunOverride: (sunOverride) => set({ sunOverride }),
  setUseDeviceClock: (useDeviceClock) => set({ useDeviceClock }),
}));
