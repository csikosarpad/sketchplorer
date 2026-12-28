import { describe, expect, it } from 'vitest';

import { MissionClock } from './MissionClock';

describe('MissionClock', () => {
  it('counts active milliseconds only and becomes critical at exactly 15 seconds', () => {
    const clock = new MissionClock(60000);
    clock.update(45000, false);
    expect(clock.remainingMs).toBe(60000);
    clock.update(44999, true);
    expect(clock.isCritical).toBe(false);
    clock.update(1, true);
    expect(clock.isCritical).toBe(true);
    clock.addBonus(15000);
    expect(clock.isCritical).toBe(false);
    expect(clock.remainingMs).toBe(30000);
  });

  it('clamps expiry, rejects late bonuses, and restores elapsed time and remaining time', () => {
    const clock = new MissionClock(60000);
    clock.update(20000, true);
    clock.addBonus(15000);
    const restored = new MissionClock(60000, clock.snapshot());
    expect(restored.snapshot()).toEqual({ remainingMs: 55000, elapsedMs: 20000 });
    restored.update(60000, true);
    expect(restored.snapshot()).toEqual({ remainingMs: 0, elapsedMs: 75000 });
    expect(restored.isExpired).toBe(true);
    expect(() => restored.addBonus(15000)).toThrow();
  });

  it('rejects invalid durations rather than silently corrupting the countdown', () => {
    expect(() => new MissionClock(0)).toThrow();
    const clock = new MissionClock(60000);
    expect(() => clock.update(NaN, true)).toThrow();
    expect(() => clock.addBonus(-1)).toThrow();
    expect(clock.remainingMs).toBe(60000);
  });
});
