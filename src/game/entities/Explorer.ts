import Phaser from 'phaser';

import { movementVelocity } from './movement';

const RADIUS = 14;
const SPEED = 220;

export class Explorer {
  public readonly body: Phaser.Physics.Arcade.Body;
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
    const marker = scene.add.circle(x, y, RADIUS, 0xd4b889, 1)
      .setStrokeStyle(3, 0x05070b, 1)
      .setDepth(2);
    scene.physics.add.existing(marker);

    if (!(marker.body instanceof Phaser.Physics.Arcade.Body)) {
      throw new Error('Unable to create the explorer physics body');
    }

    this.body = marker.body;
    this.body.setCircle(RADIUS).setCollideWorldBounds(true);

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

  public update(): void {
    const horizontal = Number(this.keys.right.isDown || this.keys.d.isDown)
      - Number(this.keys.left.isDown || this.keys.a.isDown);
    const vertical = Number(this.keys.down.isDown || this.keys.s.isDown)
      - Number(this.keys.up.isDown || this.keys.w.isDown);
    const velocity = movementVelocity(horizontal, vertical, SPEED);
    this.body.setVelocity(velocity.x, velocity.y);
  }
}
