import type Phaser from 'phaser';

import type { FlashlightConfiguration } from '../types';

const LIGHT_FLICKER_RATE = 4.8;
const LIGHT_FLICKER_DEPTH = 0.025;

export class FlashlightSystem {
  private readonly light: Phaser.GameObjects.Light;
  private elapsedSeconds = 0;

  public constructor(lights: Phaser.GameObjects.LightsManager, private readonly config: FlashlightConfiguration) {
    this.light = lights.addConeLight(
      config.origin.x,
      config.origin.y,
      config.radius,
      config.color,
      config.intensity,
      0,
      config.innerAngle,
      config.outerAngle,
    );
  }

  public setEnabled(enabled: boolean): void {
    this.light.setVisible(enabled);
  }

  public update(x: number, y: number, targetX: number, targetY: number, delta: number): void {
    this.light.setPosition(x, y);
    if (!this.light.visible) {
      return;
    }

    this.elapsedSeconds += delta / 1000;
    this.light.setConeRotation(Math.atan2(targetY - y, targetX - x));
    this.light.setIntensity(
      this.config.intensity +
        Math.sin(this.elapsedSeconds * LIGHT_FLICKER_RATE) * LIGHT_FLICKER_DEPTH,
    );
  }
}
