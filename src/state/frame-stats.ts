import { create } from "zustand";

type FrameStatsState = {
  fps: number;
  setFps: (fps: number) => void;
};

export const useFrameStats = create<FrameStatsState>((set) => ({
  fps: 0,
  setFps: (fps) => set({ fps }),
}));
