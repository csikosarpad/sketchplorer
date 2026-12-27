import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ExploreSceneState } from '../types';

interface GameStore extends ExploreSceneState {
  readonly setFlashlightEnabled: (enabled: boolean) => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      flashlightEnabled: true,
      setFlashlightEnabled: (enabled) => set({ flashlightEnabled: enabled }),
    }),
    {
      name: 'sketchplorer-game',
      partialize: (state) => ({
        flashlightEnabled: state.flashlightEnabled,
      }),
    },
  ),
);
