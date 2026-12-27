import Phaser from 'phaser';

import type { FlashlightConfiguration, GameBridge, GameViewport } from '../../types';
import { Explorer } from '../entities/Explorer';

const VIEWPORT: GameViewport = {
  width: 1280,
  height: 720,
};

const FLASHLIGHT: FlashlightConfiguration = {
  origin: { x: VIEWPORT.width / 2, y: VIEWPORT.height / 2 },
  radius: 560,
  color: 0xfff1c4,
  intensity: 1.65,
  innerAngle: Phaser.Math.DegToRad(26),
  outerAngle: Phaser.Math.DegToRad(46),
};

const LIGHT_FLICKER_RATE = 4.8;
const LIGHT_FLICKER_DEPTH = 0.025;
const ROOM_OBSTACLES = [
  { x: 160, y: 128, width: 220, height: 72 },
  { x: 860, y: 470, width: 260, height: 78 },
];
const ROUND_OBSTACLE = { x: 934, y: 178, radius: 46 };

export class ExploreScene extends Phaser.Scene {
  private explorer: Explorer | undefined;
  private flashlight: Phaser.GameObjects.Light | undefined;
  private elapsedSeconds = 0;
  private unsubscribeBridge: (() => void) | undefined;

  public constructor(private readonly bridge: GameBridge) {
    super('ExploreScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.physics.world.setBounds(46, 46, VIEWPORT.width - 92, VIEWPORT.height - 92);
    const explorer = new Explorer(this, FLASHLIGHT.origin.x, FLASHLIGHT.origin.y);
    this.explorer = explorer;
    this.createRoom(explorer);

    this.flashlight = this.lights.addConeLight(
      FLASHLIGHT.origin.x,
      FLASHLIGHT.origin.y,
      FLASHLIGHT.radius,
      FLASHLIGHT.color,
      FLASHLIGHT.intensity,
      0,
      FLASHLIGHT.innerAngle,
      FLASHLIGHT.outerAngle,
    );

    this.unsubscribeBridge = this.bridge.subscribeFlashlight((enabled) => {
      this.flashlight?.setVisible(enabled);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (!this.explorer || !this.flashlight) {
      return;
    }

    this.explorer.update();
    this.flashlight.setPosition(this.explorer.x, this.explorer.y);
    if (!this.flashlight.visible) {
      return;
    }

    const pointer = this.input.activePointer;
    const rotation = Math.atan2(
      pointer.worldY - this.explorer.y,
      pointer.worldX - this.explorer.x,
    );

    this.elapsedSeconds += delta / 1000;
    this.flashlight.setConeRotation(rotation);
    this.flashlight.setIntensity(
      FLASHLIGHT.intensity +
        Math.sin(this.elapsedSeconds * LIGHT_FLICKER_RATE) *
          LIGHT_FLICKER_DEPTH,
    );
  }

  private createRoom(explorer: Explorer): void {
    const room = this.add.graphics();
    room
      .fillStyle(0x202936, 1)
      .fillRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(12, 0x3a4556, 1)
      .strokeRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(3, 0x59677b, 0.55);

    for (let x = 120; x < VIEWPORT.width - 80; x += 96) {
      room.lineBetween(x, 40, x, VIEWPORT.height - 40);
    }

    for (let y = 120; y < VIEWPORT.height - 80; y += 96) {
      room.lineBetween(40, y, VIEWPORT.width - 40, y);
    }

    room.fillStyle(0x111720, 1);
    for (const obstacle of ROOM_OBSTACLES) {
      room.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      const body = this.physics.add.staticBody(
        obstacle.x, obstacle.y, obstacle.width, obstacle.height,
      );
      this.physics.add.collider(explorer.body, body);
    }

    const { x, y, radius } = ROUND_OBSTACLE;
    room.fillCircle(x, y, radius).setLighting(true);
    const body = this.physics.add.staticBody(x - radius, y - radius);
    body.setCircle(radius);
    this.physics.add.collider(explorer.body, body);
  }

  private handleShutdown(): void {
    this.unsubscribeBridge?.();
    this.unsubscribeBridge = undefined;
    this.flashlight = undefined;
    this.explorer = undefined;
  }
}
