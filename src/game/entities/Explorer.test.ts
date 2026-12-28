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

function createExplorer() {
  const body = new mocks.Body();
  const zone = vi.fn().mockReturnValue({ body });
  const sprite = {
    width: 128,
    height: 176,
    setLighting: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setTexture: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setTint: vi.fn().mockReturnThis(),
    setPosition: vi.fn().mockReturnThis(),
  };
  const keys = new Map(
    ['UP', 'DOWN', 'LEFT', 'RIGHT', 'W', 'A', 'S', 'D']
      .map((name) => [name, { isDown: false }]),
  );
  const scene = new Phaser.Scene();
  Object.defineProperties(scene, {
    add: { value: { zone, sprite: vi.fn().mockReturnValue(sprite) } },
    physics: { value: { add: { existing: vi.fn() } } },
    input: { value: { keyboard: { addKey: (name: string) => {
      const key = keys.get(name);
      if (!key) throw new Error(`Unknown key: ${name}`);
      return key;
    } } } },
  });
  return { explorer: new Explorer(scene, 640, 360), body, zone, sprite, keys };
}

describe('Explorer', () => {
  it('keeps a 9 px hitbox independent of artwork and moves at 140 px/s', () => {
    const { explorer, body, zone, sprite, keys } = createExplorer();
    expect(zone).toHaveBeenCalledWith(640, 360, 18, 18);
    expect(body.setCircle).toHaveBeenCalledWith(9, 0, 0);
    explorer.setAppearance({ sprite: 'chest', tint: '#5599ff' }, true);
    expect(sprite.setTexture).toHaveBeenLastCalledWith('starter-art', 'chest');
    expect(sprite.setTint).toHaveBeenLastCalledWith(0x5599ff);
    expect(body.setCircle).toHaveBeenCalledTimes(1);
    const right = keys.get('D');
    if (!right) throw new Error('Missing movement key');
    right.isDown = true;
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(140, 0);
    body.center = { x: 700, y: 375 };
    explorer.update(16);
    expect(sprite.setPosition).toHaveBeenLastCalledWith(700, 375);
  });

  it('stops its direct movement at an obstacle and accepts a new destination', () => {
    const { explorer, body } = createExplorer();
    const wall = {
      isCircle: false,
      left: 800, right: 818, top: 226, bottom: 476,
    } as Phaser.Physics.Arcade.StaticBody;
    explorer.setDestination({ x: 1000, y: 360 });
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(140, 0);

    body.center.x = 791;
    explorer.stopAtObstacle(wall);
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(0, 0);

    explorer.setDestination({ x: 500, y: 360 });
    explorer.stopAtObstacle(wall);
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(-140, 0);
  });

  it('does not interrupt keyboard movement on collision and cancels the destination', () => {
    const { explorer, body, keys } = createExplorer();
    const right = keys.get('D');
    if (!right) throw new Error('Missing movement key');
    explorer.setDestination({ x: 500, y: 360 });
    right.isDown = true;
    explorer.update(16);
    body.setVelocity.mockClear();
    explorer.stopAtObstacle();
    expect(body.setVelocity).not.toHaveBeenCalled();
    right.isDown = false;
    explorer.update(16);
    expect(body.setVelocity).toHaveBeenLastCalledWith(0, 0);
  });
});
