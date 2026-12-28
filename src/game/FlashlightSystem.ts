import type Phaser from 'phaser';

import type { FlashlightConfiguration } from '@/types';

const LIGHT_FLICKER_RATE = 4.8;
const LIGHT_FLICKER_DEPTH = 0.025;

export class FlashlightSystem {
  private readonly light: Phaser.GameObjects.Light;
  private elapsedSeconds = 0;
  private critical = false;
  private reducedMotion = false;

  public constructor(lights: Pick<Phaser.GameObjects.LightsManager, 'addConeLight'>,
    private readonly config: FlashlightConfiguration) {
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

  public setCritical(critical: boolean): void {
    this.critical = critical;
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public snapshot(): { enabled: boolean; elapsedSeconds: number } {
    return { enabled: this.light.visible, elapsedSeconds: this.elapsedSeconds };
  }

  public restore(state: { enabled: boolean; elapsedSeconds: number }): void {
    this.elapsedSeconds = state.elapsedSeconds;
    this.setEnabled(state.enabled);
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
        (this.reducedMotion ? 0 : Math.sin(this.elapsedSeconds * LIGHT_FLICKER_RATE)
          * (this.critical ? 0.12 : LIGHT_FLICKER_DEPTH)),
    );
  }
}
