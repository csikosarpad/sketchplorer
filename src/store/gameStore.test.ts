import { beforeEach, describe, expect, it, vi } from 'vitest';

import { gameBridge } from './gameBridge';
import { useGameStore } from './gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({ flashlightEnabled: true });
  });

  it('updates and persists the flashlight preference', () => {
    useGameStore.getState().setFlashlightEnabled(false);

    expect(useGameStore.getState().flashlightEnabled).toBe(false);
    expect(localStorage.getItem('sketchplorer-game')).toContain(
      '"flashlightEnabled":false',
    );
  });

  it('synchronizes the flashlight once per change and stops after unsubscribe', () => {
    useGameStore.getState().setFlashlightEnabled(false);
    const listener = vi.fn();
    const unsubscribe = gameBridge.subscribeFlashlight(listener);

    expect(listener.mock.calls).toEqual([[false]]);
    useGameStore.getState().setFlashlightEnabled(true);
    useGameStore.getState().setFlashlightEnabled(true);
    expect(listener.mock.calls).toEqual([[false], [true]]);

    unsubscribe();
    useGameStore.getState().setFlashlightEnabled(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
