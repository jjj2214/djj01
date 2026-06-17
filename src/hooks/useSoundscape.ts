import { create } from 'zustand';

interface SoundscapeState {
  mouseX: number;
  mouseY: number;
  isPressed: boolean;
  isInitialized: boolean;
  forestWeight: number;
  fireWeight: number;
  oceanWeight: number;
  setMouse: (x: number, y: number) => void;
  setPressed: (pressed: boolean) => void;
  setInitialized: (v: boolean) => void;
  setWeights: (forest: number, fire: number, ocean: number) => void;
}

export const useSoundscapeStore = create<SoundscapeState>((set) => ({
  mouseX: 0.5,
  mouseY: 0.5,
  isPressed: false,
  isInitialized: false,
  forestWeight: 0,
  fireWeight: 1,
  oceanWeight: 0,
  setMouse: (x, y) => set({ mouseX: x, mouseY: y }),
  setPressed: (pressed) => set({ isPressed: pressed }),
  setInitialized: (v) => set({ isInitialized: v }),
  setWeights: (forest, fire, ocean) => set({ forestWeight: forest, fireWeight: fire, oceanWeight: ocean }),
}));
