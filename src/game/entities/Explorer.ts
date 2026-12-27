import Phaser from 'phaser';

import type { Point2D } from '@/types';
import { movementVelocity } from './movement';

export const EXPLORER_RADIUS = 9;
const MARKER_RADIUS = 11;
const SPEED = 140;
const DESTINATION_TOLERANCE = 4;

export class Explorer {
  public readonly body: Phaser.Physics.Arcade.Body;
  private path: Point2D[] = [];
  private pathIndex = 0;
  private readonly keys: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
  };

  public constructor(scene: Phaser.Scene, x: number, y: number) {
    const marker = scene.add.circle(x, y, MARKER_RADIUS, 0xd4b889, 1)
      .setStrokeStyle(2, 0x05070b, 1)
      .setDepth(2);
    scene.physics.add.existing(marker);

    if (!(marker.body instanceof Phaser.Physics.Arcade.Body)) {
      throw new Error('Unable to create the explorer physics body');
    }

    this.body = marker.body;
    const offset = MARKER_RADIUS - EXPLORER_RADIUS;
    this.body.setCircle(EXPLORER_RADIUS, offset, offset).setCollideWorldBounds(true, 0, 0, true);

    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable');
    }

    this.keys = {
      up: keyboard.addKey('UP'),
      down: keyboard.addKey('DOWN'),
      left: keyboard.addKey('LEFT'),
      right: keyboard.addKey('RIGHT'),
      w: keyboard.addKey('W'),
      a: keyboard.addKey('A'),
      s: keyboard.addKey('S'),
      d: keyboard.addKey('D'),
    };
  }

  public get x(): number {
    return this.body.center.x;
  }

  public get y(): number {
    return this.body.center.y;
  }

  public setDestination(destination: Point2D): void {
    this.setPath([destination]);
  }

  public setPath(path: Point2D[]): void {
    this.path = path;
    this.pathIndex = 0;
  }

  public cancelPath(): void {
    this.path = [];
    this.pathIndex = 0;
    this.body.setVelocity(0, 0);
  }

  public stopAtObstacle(obstacle?: Phaser.Physics.Arcade.StaticBody): void {
    const destination = this.path[this.pathIndex];
    if (!destination) {
      return;
    }
    if (obstacle) {
      const nearestX = obstacle.isCircle
        ? obstacle.center.x : Math.max(obstacle.left, Math.min(this.x, obstacle.right));
      const nearestY = obstacle.isCircle
        ? obstacle.center.y : Math.max(obstacle.top, Math.min(this.y, obstacle.bottom));
      const direction = (destination.x - this.x) * (nearestX - this.x)
        + (destination.y - this.y) * (nearestY - this.y);
      if (direction <= 0) {
        return;
      }
    }
    this.cancelPath();
  }

  public update(delta: number): boolean {
    const horizontal = Number(this.keys.right.isDown || this.keys.d.isDown)
      - Number(this.keys.left.isDown || this.keys.a.isDown);
    const vertical = Number(this.keys.down.isDown || this.keys.s.isDown)
      - Number(this.keys.up.isDown || this.keys.w.isDown);
    const manual = this.keys.up.isDown || this.keys.down.isDown
      || this.keys.left.isDown || this.keys.right.isDown
      || this.keys.w.isDown || this.keys.a.isDown || this.keys.s.isDown || this.keys.d.isDown;
    if (manual) {
      this.path = [];
      this.pathIndex = 0;
    }

    while (!manual && this.pathIndex < this.path.length
      && Math.hypot(this.path[this.pathIndex].x - this.x, this.path[this.pathIndex].y - this.y)
        <= DESTINATION_TOLERANCE) {
      this.pathIndex += 1;
    }
    const destination = !manual ? this.path[this.pathIndex] : undefined;
    const distance = destination ? Math.hypot(destination.x - this.x, destination.y - this.y) : 0;
    const speed = destination ? Math.min(SPEED, distance * 1000 / Math.max(delta, 1000 / 60)) : SPEED;
    const velocity = destination
      ? movementVelocity(destination.x - this.x, destination.y - this.y, speed)
      : movementVelocity(horizontal, vertical, SPEED);
    this.body.setVelocity(velocity.x, velocity.y);
    return manual;
  }
}
