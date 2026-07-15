import { create } from "zustand";

type FrameStatsState = {
  fps: number;
  drawCalls: number;
  setFps: (fps: number) => void;
  setDrawCalls: (drawCalls: number) => void;
};

export const useFrameStats = create<FrameStatsState>((set) => ({
  fps: 0,
  drawCalls: 0,
  setFps: (fps) => set({ fps }),
  setDrawCalls: (drawCalls) => set({ drawCalls }),
}));
