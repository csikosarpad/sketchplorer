import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { Mission } from './Mission';
import { missionSchema } from '@/types/mission';

const loadDefinition = () => missionSchema.parse(
  JSON.parse(readFileSync(resolve('public', 'levels', 'first-mission.json'), 'utf8')),
);

describe('first mission', () => {
  it('rejects missing, duplicate and non-integer map positions', () => {
    const definition = loadDefinition();
    const rooms = definition.rooms.map(({ mapPosition: _mapPosition, ...room }) => room);
    expect(missionSchema.safeParse({ ...definition, rooms }).success).toBe(false);
    definition.rooms[1].mapPosition = { ...definition.rooms[0].mapPosition };
    expect(missionSchema.safeParse(definition).success).toBe(false);
    definition.rooms[1].mapPosition = { x: 1.5, y: 0 };
    expect(missionSchema.safeParse(definition).success).toBe(false);
  });

  it('keeps a locked door closed until its key has been collected', () => {
    const mission = new Mission(loadDefinition());
    expect(mission.canEnterDoor('passage')).toBe(false);
    expect(mission.enterDoor('passage')).toBeNull();
    expect(mission.room.id).toBe('entry');
    expect(mission.visitedRooms.size).toBe(1);
    expect(mission.openDoors.size).toBe(0);
  });

  it('consumes a key once and preserves the open connection when backtracking', () => {
    const mission = new Mission(loadDefinition());
    expect(mission.collectKey('entry-key')).toBe(true);
    expect(mission.canEnterDoor('passage')).toBe(true);
    expect(mission.enterDoor('passage')).toEqual({ x: 220, y: 360 });
    expect(mission.inventory.size).toBe(0);
    expect(mission.room.id).toBe('hall');
    expect(mission.visitedRooms.size).toBe(2);
    expect(mission.enterDoor('passage')).toEqual({ x: 1040, y: 360 });
    expect(mission.room.id).toBe('entry');
    expect(mission.collectKey('entry-key')).toBe(false);
    expect(mission.inventory.size).toBe(0);
    expect(mission.openDoors.has('passage')).toBe(true);
    expect(mission.enterDoor('passage')).not.toBeNull();
  });

  it('rejects invalid room, key and door references', () => {
    const missingRoom = loadDefinition();
    missingRoom.rooms[0].doors[0].targetRoomId = 'missing';
    expect(missionSchema.safeParse(missingRoom).success).toBe(false);
    const missingDoor = loadDefinition();
    missingDoor.rooms[0].keys[0].doorId = 'missing';
    expect(missionSchema.safeParse(missingDoor).success).toBe(false);
    const mission = new Mission(loadDefinition());
    expect(() => mission.collectKey('missing')).toThrow('Unknown key');
    expect(() => mission.enterDoor('missing')).toThrow('Unknown door');
  });

  it('rejects duplicate IDs, inconsistent locks, and rooms without a local matching key', () => {
    const duplicateRoom = loadDefinition();
    duplicateRoom.rooms[1].id = duplicateRoom.rooms[0].id;
    expect(missionSchema.safeParse(duplicateRoom).success).toBe(false);
    const duplicateKey = loadDefinition();
    duplicateKey.rooms[1].keys[0].id = duplicateKey.rooms[0].keys[0].id;
    expect(missionSchema.safeParse(duplicateKey).success).toBe(false);
    const inconsistentLock = loadDefinition();
    inconsistentLock.rooms[1].doors[0].locked = false;
    expect(missionSchema.safeParse(inconsistentLock).success).toBe(false);
    const noKey = loadDefinition();
    noKey.rooms[0].keys = [];
    expect(missionSchema.safeParse(noKey).success).toBe(false);
  });

  it('preserves room lighting and collected items when backtracking', () => {
    const mission = new Mission(loadDefinition());
    expect(mission.activateSwitch('entry-light')).toBe(true);
    expect(mission.activateSwitch('entry-light')).toBe(false);
    mission.collectKey('entry-key');
    mission.enterDoor('passage');
    expect(mission.litRooms.has('hall')).toBe(false);
    mission.collectItem('treasure');
    mission.enterDoor('passage');
    expect(mission.litRooms.has('entry')).toBe(true);
    mission.enterDoor('passage');
    expect(mission.collectItem('treasure')).toBe(false);
    expect(mission.treasuresCollected).toBe(1);
  });

  for (const collectTreasure of [false, true]) {
    it(`requires the main objective and exits with a ${collectTreasure ? 'full' : 'partial'} result`, () => {
      const mission = new Mission(loadDefinition());
      mission.collectKey('entry-key');
      mission.enterDoor('passage');
      mission.collectKey('hall-key');
      expect(mission.openExit()).toBe(true);
      if (collectTreasure) mission.collectItem('treasure');
      expect(mission.completeAtExit()).toBeNull();
      mission.collectItem('relic');
      mission.enterDoor('passage');
      expect(mission.completeAtExit()).toBeNull();
      mission.enterDoor('passage');
      expect(mission.completeAtExit()).toBe(collectTreasure ? 'full' : 'partial');
      expect(mission.collectItem('treasure')).toBe(false);
      expect(mission.activateSwitch('hall-light')).toBe(false);
      expect(mission.canEnterDoor('passage')).toBe(false);
      expect(mission.enterDoor('passage')).toBeNull();
      expect(mission.completeAtExit()).toBe(collectTreasure ? 'full' : 'partial');
    });
  }

  it('requires every mandatory objective, not just the relic in the exit room', () => {
    const definition = loadDefinition();
    definition.rooms[0].items.push({
      id: 'entry-objective', kind: 'objective', position: { x: 700, y: 450 },
    });
    const mission = new Mission(definition);
    mission.collectKey('entry-key');
    mission.enterDoor('passage');
    mission.collectKey('hall-key');
    mission.openExit();
    mission.collectItem('relic');
    expect(mission.completeAtExit()).toBeNull();
    mission.enterDoor('passage');
    mission.collectItem('entry-objective');
    mission.enterDoor('passage');
    expect(mission.completeAtExit()).toBe('partial');
  });

  it('rejects missing objectives, missing or multiple exits, and duplicate object IDs', () => {
    const noObjective = loadDefinition();
    noObjective.rooms[1].items = noObjective.rooms[1].items.filter((item) => item.kind !== 'objective');
    expect(missionSchema.safeParse(noObjective).success).toBe(false);
    const noExit = loadDefinition();
    noExit.rooms[1].exit = null;
    expect(missionSchema.safeParse(noExit).success).toBe(false);
    const twoExits = loadDefinition();
    twoExits.rooms[0].exit = {
      id: 'entry-exit', locked: false, x: 1000, y: 330, width: 30, height: 60,
    };
    expect(missionSchema.safeParse(twoExits).success).toBe(false);
    const duplicate = loadDefinition();
    duplicate.rooms[1].items[0].id = duplicate.rooms[0].switches[0].id;
    expect(missionSchema.safeParse(duplicate).success).toBe(false);
  });

  it('changes treasure artwork and colors without changing collection rules', () => {
    const definition = loadDefinition();
    definition.rooms[1].items[1].appearance = {
      sprite: 'chest', tint: '#aaddff', litTint: '#ffffff',
    };
    const mission = new Mission(missionSchema.parse(definition));
    mission.collectKey('entry-key');
    mission.enterDoor('passage');
    mission.collectKey('hall-key');
    mission.openExit();
    expect(mission.collectItem('treasure')).toBe(true);
    expect(mission.collectItem('treasure')).toBe(false);
    expect(mission.treasuresCollected).toBe(1);
    expect(mission.treasureCount).toBe(1);
    expect(mission.completeAtExit()).toBeNull();
    mission.collectItem('relic');
    expect(mission.completeAtExit()).toBe('full');
  });

  it('rejects unknown artwork, malformed colors and unrecognized appearance fields', () => {
    for (const appearance of [
      { sprite: 'missing' },
      { sprite: 'chest', tint: 'blue' },
      { sprite: 'potion', litTint: '#fff' },
      { sprite: 'scroll', collisionRadius: 100 },
    ]) {
      const definition = loadDefinition();
      const item = { ...definition.rooms[1].items[1], appearance };
      const rooms = definition.rooms.map((room, index) => index === 1
        ? { ...room, items: [room.items[0], item] } : room);
      expect(missionSchema.safeParse({ ...definition, rooms }).success).toBe(false);
    }
  });

  it('does not open the exit for a relic or room lighting, consumes only the exit key', () => {
    const mission = new Mission(loadDefinition());
    mission.collectKey('entry-key');
    mission.enterDoor('passage');
    mission.collectItem('relic');
    mission.activateSwitch('hall-light');
    expect(mission.canEnterExit()).toBe(false);
    expect(mission.openExit()).toBe(false);
    expect(mission.openDoors.has('mission-exit')).toBe(false);
    expect(mission.completeAtExit()).toBeNull();
    mission.collectKey('hall-key');
    expect(mission.canEnterExit()).toBe(true);
    expect(mission.openDoors.has('mission-exit')).toBe(false);
    expect(mission.openExit()).toBe(true);
    expect(mission.inventory.size).toBe(0);
    expect(mission.openExit()).toBe(false);
    mission.enterDoor('passage');
    mission.enterDoor('passage');
    expect(mission.openDoors.has('mission-exit')).toBe(true);
    expect(mission.completeAtExit()).toBe('partial');
  });

  it('rejects exits that reuse connection IDs and keys that reference a different room', () => {
    const definition = loadDefinition();
    const exit = definition.rooms[1].exit;
    if (!exit) throw new Error('Missing test exit');
    exit.id = 'passage';
    expect(missionSchema.safeParse(definition).success).toBe(false);
    const foreignKey = loadDefinition();
    foreignKey.rooms[0].keys[0].doorId = 'mission-exit';
    expect(missionSchema.safeParse(foreignKey).success).toBe(false);
  });
});
