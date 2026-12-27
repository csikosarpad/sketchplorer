import Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';

import { Explorer } from './Explorer';

const mocks = vi.hoisted(() => ({
  Body: class {
    public center = { x: 640, y: 360 };
    public setCircle = vi.fn().mockReturnThis();
    public setCollideWorldBounds = vi.fn().mockReturnThis();
    public setVelocity = vi.fn();
  },
}));

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Physics: { Arcade: { Body: mocks.Body } },
  },
}));

describe('Explorer', () => {
  it('centers a 9 px hitbox inside the marker and moves at 140 px/s', () => {
    const body = new mocks.Body();
    const marker = {
      body,
      setStrokeStyle: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
    };
    const circle = vi.fn().mockReturnValue(marker);
    const keys = new Map(
      ['UP', 'DOWN', 'LEFT', 'RIGHT', 'W', 'A', 'S', 'D']
        .map((name) => [name, { isDown: false }]),
    );
    const scene = new Phaser.Scene();
    Object.defineProperties(scene, {
      add: { value: { circle } },
      physics: { value: { add: { existing: vi.fn() } } },
      input: { value: { keyboard: { addKey: (name: string) => {
        const key = keys.get(name);
        if (!key) throw new Error(`Unknown key: ${name}`);
        return key;
      } } } },
    });

    const explorer = new Explorer(scene, 640, 360);
    expect(circle).toHaveBeenCalledWith(640, 360, 11, 0xd4b889, 1);
    expect(body.setCircle).toHaveBeenCalledWith(9, 2, 2);
    const right = keys.get('D');
    if (!right) throw new Error('Missing movement key');
    right.isDown = true;
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(140, 0);
  });
});
