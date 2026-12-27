import Phaser from 'phaser';

import { useGameStore } from '../../store/gameStore';
import type { FlashlightConfiguration, GameViewport } from '../../types';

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

export class ExploreScene extends Phaser.Scene {
  private flashlight: Phaser.GameObjects.Light | undefined;
  private elapsedSeconds = 0;
  private unsubscribeStore: (() => void) | undefined;

  public constructor() {
    super('ExploreScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.createRoom();
    this.createExplorerMarker();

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

    let flashlightEnabled = useGameStore.getState().flashlightEnabled;
    this.flashlight.setVisible(flashlightEnabled);
    this.unsubscribeStore = useGameStore.subscribe((state) => {
      if (state.flashlightEnabled === flashlightEnabled) {
        return;
      }

      flashlightEnabled = state.flashlightEnabled;
      this.flashlight?.setVisible(flashlightEnabled);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (!this.flashlight || !this.flashlight.visible) {
      return;
    }

    const pointer = this.input.activePointer;
    const rotation = Math.atan2(
      pointer.worldY - FLASHLIGHT.origin.y,
      pointer.worldX - FLASHLIGHT.origin.x,
    );

    this.elapsedSeconds += delta / 1000;
    this.flashlight.setConeRotation(rotation);
    this.flashlight.setIntensity(
      FLASHLIGHT.intensity +
        Math.sin(this.elapsedSeconds * LIGHT_FLICKER_RATE) *
          LIGHT_FLICKER_DEPTH,
    );
  }

  private createRoom(): void {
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

    room
      .fillStyle(0x111720, 1)
      .fillRect(160, 128, 220, 72)
      .fillRect(860, 470, 260, 78)
      .fillStyle(0x111720, 1)
      .fillCircle(934, 178, 46)
      .setLighting(true);
  }

  private createExplorerMarker(): void {
    this.add
      .circle(
        FLASHLIGHT.origin.x,
        FLASHLIGHT.origin.y,
        14,
        0xd4b889,
        1,
      )
      .setStrokeStyle(3, 0x05070b, 1)
      .setDepth(2);
  }

  private handleShutdown(): void {
    this.unsubscribeStore?.();
    this.unsubscribeStore = undefined;
    this.flashlight = undefined;
  }
}
