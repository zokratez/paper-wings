import { create } from "zustand";

export type ReflectionMode = "A" | "B";
export type WeatherState = "clear" | "overcast" | "rain";

type WetlandControls = {
  mode: ReflectionMode;
  weather: WeatherState;
  sunOverride: number | null;
  setMode: (mode: ReflectionMode) => void;
  setWeather: (weather: WeatherState) => void;
  setSunOverride: (sunT: number | null) => void;
};

export const useWetlandControls = create<WetlandControls>((set) => ({
  mode: "A",
  weather: "clear",
  sunOverride: null,
  setMode: (mode) => set({ mode }),
  setWeather: (weather) => set({ weather }),
  setSunOverride: (sunOverride) => set({ sunOverride }),
}));
