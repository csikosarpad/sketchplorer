import type { GameBridge } from '@/types';
import { useGameStore } from './gameStore';

export const gameBridge: GameBridge = {
  setFlashlightEnabled(enabled) {
    useGameStore.getState().setFlashlightEnabled(enabled);
  },
  subscribeFlashlight(listener) {
    let enabled = useGameStore.getState().flashlightEnabled;
    const unsubscribe = useGameStore.subscribe((state) => {
      if (state.flashlightEnabled !== enabled) {
        enabled = state.flashlightEnabled;
        listener(enabled);
      }
    });
    listener(enabled);
    return unsubscribe;
  },
};
