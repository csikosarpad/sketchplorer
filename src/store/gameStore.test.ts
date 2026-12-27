import { beforeEach, describe, expect, it } from 'vitest';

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
});
