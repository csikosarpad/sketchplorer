import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

import { Mission } from './Mission';
import { MissionClock } from './MissionClock';
import { MissionSaveStore } from './MissionSaveStore';
import { missionSchema } from '@/types/mission';
import { validateMissionSnapshot, type MissionSnapshot } from '@/types/missionSnapshot';

const definition = missionSchema.parse(JSON.parse(readFileSync(resolve('public', 'levels', 'first-mission.json'), 'utf8')));
const key = `sketchplorer-mission:${definition.id}`;

function createSnapshot(): MissionSnapshot {
  const mission = new Mission(definition);
  const clock = new MissionClock(definition.startingTimeMs);
  mission.activateSwitch('entry-light');
  clock.addBonus(mission.collectBonus('entry-time'));
  mission.collectKey('entry-key');
  mission.enterDoor('passage');
  mission.collectItem('relic');
  mission.collectKey('hall-key');
  clock.update(20000, true);
  return {
    version: 1, missionId: definition.id, definitionSignature: JSON.stringify(definition),
    ...mission.snapshotState(), position: { x: 800, y: 360 }, clock: clock.snapshot(),
    light: { type: 'flashlight', enabled: false, aim: { x: 1050, y: 420 }, elapsedSeconds: 20 },
  };
}

describe('MissionSaveStore', () => {
  beforeEach(() => localStorage.clear());

  it('persists and restores every room, consumed and held keys, objectives, bonuses, time and light', () => {
    const store = new MissionSaveStore(localStorage);
    expect(store.load(definition)).toBeNull();
    const snapshot = createSnapshot();
    store.save(snapshot, definition);
    expect(store.load(definition)).toEqual(snapshot);
    const restored = new Mission(definition, store.load(definition) ?? undefined);
    expect(restored.room.id).toBe('hall');
    expect(restored.canEnterExit()).toBe(true);
    expect(restored.openDoors.has('mission-exit')).toBe(false);
    restored.enterDoor('passage');
    expect(restored.litRooms.has('entry')).toBe(true);
    expect(restored.collectKey('entry-key')).toBe(false);
    expect(restored.collectBonus('entry-time')).toBe(0);
    expect(restored.collectedItems.has('relic')).toBe(true);
    expect(restored.snapshotState().collectedBonusIds).toEqual(['entry-time']);
    expect(snapshot.roomId).toBe('hall');
  });

  it('explicitly migrates pre-map signatures in memory without overwriting the stored save', () => {
    const store = new MissionSaveStore(localStorage);
    const snapshot = createSnapshot();
    const legacyDefinition = {
      ...definition,
      rooms: definition.rooms.map(({ mapPosition: _mapPosition, ...room }) => room),
    };
    const raw = JSON.stringify({ ...snapshot, definitionSignature: JSON.stringify(legacyDefinition) });
    localStorage.setItem(key, raw);
    const migrated = store.load(definition);
    expect(migrated).toEqual(snapshot);
    expect(localStorage.getItem(key)).toBe(raw);
    if (!migrated) throw new Error('Expected a migrated snapshot');
    store.save(migrated, definition);
    expect(JSON.parse(localStorage.getItem(key) ?? 'null')).toEqual(snapshot);
  });

  it('does not use migration to accept changed gameplay or invalid snapshot state', () => {
    const store = new MissionSaveStore(localStorage);
    const snapshot = createSnapshot();
    const legacyDefinition = {
      ...definition,
      rooms: definition.rooms.map(({ mapPosition: _mapPosition, ...room }) => room),
    };
    for (const invalid of [
      { ...snapshot, definitionSignature: JSON.stringify({ ...legacyDefinition, startingTimeMs: 61000 }) },
      { ...snapshot, definitionSignature: JSON.stringify(legacyDefinition), inventory: ['missing'] },
      { ...snapshot, definitionSignature: JSON.stringify(legacyDefinition), version: 2 },
    ]) {
      const raw = JSON.stringify(invalid);
      localStorage.setItem(key, raw);
      expect(() => store.load(definition)).toThrow();
      expect(localStorage.getItem(key)).toBe(raw);
    }
  });

  it('rejects incompatible definitions, duplicate or unknown IDs, impossible keys, time and positions', () => {
    const snapshot = createSnapshot();
    for (const invalid of [
      { ...snapshot, version: 2 },
      { ...snapshot, inventory: ['missing'] },
      { ...snapshot, collectedItems: ['relic', 'relic'] },
      { ...snapshot, collectedBonusIds: ['unknown'] },
      { ...snapshot, openDoors: [] },
      { ...snapshot, visitedRooms: ['hall'] },
      { ...snapshot, clock: { remainingMs: 55001, elapsedMs: 20000 } },
      { ...snapshot, position: { x: 170, y: 100 } },
      { ...snapshot, extra: true },
    ]) expect(() => validateMissionSnapshot(invalid, definition)).toThrow();
    expect(() => validateMissionSnapshot(snapshot, { ...definition, startingTimeMs: 61000 })).toThrow('incompatible');
  });

  it('does not overwrite a valid save when validation or the storage write fails', () => {
    const store = new MissionSaveStore(localStorage);
    const snapshot = createSnapshot();
    store.save(snapshot, definition);
    const previous = localStorage.getItem(key);
    expect(() => store.save({ ...snapshot, inventory: ['missing'] }, definition)).toThrow();
    const failing = new MissionSaveStore({
      getItem: (id) => localStorage.getItem(id),
      setItem: () => { throw new DOMException('Storage full', 'QuotaExceededError'); },
    });
    expect(() => failing.save(snapshot, definition)).toThrow('Storage full');
    expect(localStorage.getItem(key)).toBe(previous);
  });

  it('surfaces corrupted or incompatible persisted saves instead of treating them as absent', () => {
    const store = new MissionSaveStore(localStorage);
    for (const raw of ['{', JSON.stringify({ ...createSnapshot(), missionId: 'other' })]) {
      localStorage.setItem(key, raw);
      expect(() => store.load(definition)).toThrow();
      expect(localStorage.getItem(key)).toBe(raw);
    }
  });

  it('validates positive mission times, bonuses and global bonus IDs', () => {
    expect(missionSchema.safeParse({ ...definition, startingTimeMs: 0 }).success).toBe(false);
    const invalid = structuredClone(definition);
    invalid.rooms[0].timeBonuses[0].bonusMs = -1;
    expect(missionSchema.safeParse(invalid).success).toBe(false);
    invalid.rooms[0].timeBonuses[0].bonusMs = 15000;
    invalid.rooms[0].timeBonuses[0].id = 'entry-key';
    expect(missionSchema.safeParse(invalid).success).toBe(false);
  });
});
