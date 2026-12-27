import { describe, expect, it } from 'vitest';

import { movementVelocity } from './movement';

describe('movementVelocity', () => {
  it('keeps diagonal movement at the same speed as axial movement', () => {
    const axial = movementVelocity(1, 0, 220);
    const diagonal = movementVelocity(1, -1, 220);
    expect(axial).toEqual({ x: 220, y: 0 });
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(220);
    expect(diagonal.x).toBeCloseTo(-diagonal.y);
  });

  it('stops without directional input', () => {
    expect(movementVelocity(0, 0, 220)).toEqual({ x: 0, y: 0 });
  });
});
