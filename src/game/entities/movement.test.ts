import { describe, expect, it } from 'vitest';

import { movementVelocity } from './movement';

describe('movementVelocity', () => {
  it('keeps diagonal movement at the same speed as axial movement', () => {
    const axial = movementVelocity(1, 0, 140);
    const diagonal = movementVelocity(1, -1, 140);
    expect(axial).toEqual({ x: 140, y: 0 });
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(140);
    expect(diagonal.x).toBeCloseTo(-diagonal.y);
  });

  it('stops without directional input', () => {
    expect(movementVelocity(0, 0, 140)).toEqual({ x: 0, y: 0 });
  });
});
