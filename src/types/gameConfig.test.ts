import { describe, expect, it } from 'vitest';

import { gameConfigSchema } from '@/types/gameConfig';

describe('gameConfigSchema', () => {
  it.each(['stop-at-obstacle', 'pathfinding'])('accepts the %s movement mode', (pointerMovement) => {
    expect(gameConfigSchema.parse({ pointerMovement })).toEqual({ pointerMovement });
  });

  it.each([{}, { pointerMovement: 'unknown' }, { pointerMovement: true }])(
    'rejects invalid movement configuration %o',
    (config) => {
      expect(gameConfigSchema.safeParse(config).success).toBe(false);
    },
  );
});
