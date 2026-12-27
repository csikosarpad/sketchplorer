import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { Mission } from './Mission';
import { missionSchema } from '@/types/mission';

const loadDefinition = () => missionSchema.parse(
  JSON.parse(readFileSync(resolve('public', 'levels', 'first-mission.json'), 'utf8')),
);

describe('first mission', () => {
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
});
