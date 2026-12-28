import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';

import { FlashlightSystem } from './FlashlightSystem';
import type { FlashlightConfiguration } from '@/types';

const config: FlashlightConfiguration = {
  origin: { x: 640, y: 360 }, radius: 240, color: 0xfff1c4,
  intensity: 1.65, innerAngle: 0.4, outerAngle: 0.8,
};

function createFlashlight() {
  const light = {
    visible: true,
    setVisible: vi.fn<Phaser.GameObjects.Light['setVisible']>()
      .mockImplementation(function (this: Phaser.GameObjects.Light, enabled: boolean) {
        this.visible = enabled;
        return this;
      }),
    setPosition: vi.fn<Phaser.GameObjects.Light['setPosition']>().mockReturnThis(),
    setConeRotation: vi.fn<Phaser.GameObjects.Light['setConeRotation']>().mockReturnThis(),
    setIntensity: vi.fn<Phaser.GameObjects.Light['setIntensity']>().mockReturnThis(),
  };
  const fixture: Pick<Phaser.GameObjects.Light, keyof typeof light> = light;
  const lights = {
    addConeLight: vi.fn<Phaser.GameObjects.LightsManager['addConeLight']>()
      .mockReturnValue(fixture as Phaser.GameObjects.Light),
  };
  return { system: new FlashlightSystem(lights, config), light };
}

describe('FlashlightSystem', () => {
  it('adds a subtle critical flicker and disables flicker for reduced motion', () => {
    const { system, light } = createFlashlight();
    system.update(640, 360, 800, 360, 100);
    const normal = light.setIntensity.mock.calls[0][0];
    system.restore({ enabled: true, elapsedSeconds: 0 });
    system.setCritical(true);
    system.update(640, 360, 800, 360, 100);
    const critical = light.setIntensity.mock.calls[1][0];
    expect(critical - config.intensity).toBeGreaterThan((normal - config.intensity) * 4);
    expect(Math.abs(critical - config.intensity)).toBeLessThan(0.13);
    system.setReducedMotion(true);
    system.update(640, 360, 800, 360, 100);
    expect(light.setIntensity).toHaveBeenLastCalledWith(config.intensity);
  });

  it('restores enabled state and flicker phase without advancing on zero delta or while off', () => {
    const { system, light } = createFlashlight();
    system.update(640, 360, 800, 360, 220);
    const state = system.snapshot();
    const intensity = light.setIntensity.mock.calls[0][0];
    system.update(640, 360, 800, 360, 500);
    system.restore(state);
    system.update(640, 360, 800, 360, 0);
    expect(light.setIntensity).toHaveBeenLastCalledWith(intensity);
    system.setEnabled(false);
    system.update(640, 360, 800, 360, 1000);
    expect(system.snapshot()).toEqual({ ...state, enabled: false });
  });
});
