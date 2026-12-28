import { z } from 'zod';

import type { MissionDefinition } from './mission';
import { roomPointSchema } from './roomGeometry';

const ids = z.array(z.string().min(1)).refine((values) => new Set(values).size === values.length,
  'Snapshot IDs must be unique');

export const missionStateSchema = z.strictObject({
  roomId: z.string().min(1),
  collectedKeys: ids,
  inventory: ids,
  openDoors: ids,
  visitedRooms: ids,
  litRooms: ids,
  collectedItems: ids,
  collectedBonusIds: ids,
});

export const missionSnapshotSchema = missionStateSchema.safeExtend({
  version: z.literal(1),
  missionId: z.string().min(1),
  definitionSignature: z.string(),
  position: roomPointSchema,
  clock: z.strictObject({ remainingMs: z.number().positive(), elapsedMs: z.number().nonnegative() }),
  light: z.strictObject({
    type: z.literal('flashlight'),
    enabled: z.boolean(),
    aim: z.strictObject({ x: z.number(), y: z.number() }),
    elapsedSeconds: z.number().nonnegative(),
  }),
});

export type MissionStateSnapshot = z.infer<typeof missionStateSchema>;
export type MissionSnapshot = z.infer<typeof missionSnapshotSchema>;

export function migrateMissionSnapshot(value: unknown, definition: MissionDefinition): MissionSnapshot {
  const snapshot = missionSnapshotSchema.parse(value);
  const legacyDefinition = {
    ...definition,
    rooms: definition.rooms.map(({ mapPosition: _mapPosition, ...room }) => room),
  };
  if (snapshot.definitionSignature === JSON.stringify(legacyDefinition)) {
    snapshot.definitionSignature = JSON.stringify(definition);
  }
  return validateMissionSnapshot(snapshot, definition);
}

export function validateMissionSnapshot(value: unknown, definition: MissionDefinition): MissionSnapshot {
  const snapshot = missionSnapshotSchema.parse(value);
  const fail = (condition: boolean, message: string) => {
    if (condition) throw new Error(message);
  };
  fail(snapshot.missionId !== definition.id || snapshot.definitionSignature !== JSON.stringify(definition),
    'Saved mission is incompatible with the level definition');
  const rooms = new Set(definition.rooms.map((room) => room.id));
  const keys = definition.rooms.flatMap((room) => room.keys);
  const doors = definition.rooms.flatMap((room) => [...room.doors, ...(room.exit ? [room.exit] : [])]);
  const items = definition.rooms.flatMap((room) => room.items);
  const bonuses = definition.rooms.flatMap((room) => room.timeBonuses);
  fail(!rooms.has(snapshot.roomId) || !snapshot.visitedRooms.includes(snapshot.roomId), 'Invalid current room');
  fail(!snapshot.visitedRooms.includes(definition.startRoomId), 'The start room must have been visited');
  for (const id of [...snapshot.visitedRooms, ...snapshot.litRooms]) {
    fail(!rooms.has(id), `Unknown saved room: ${id}`);
  }
  for (const id of snapshot.litRooms) {
    fail(!snapshot.visitedRooms.includes(id), 'An unvisited room cannot be lit');
    fail(!definition.rooms.some((room) => room.id === id && room.switches.length > 0),
      'A room without a switch cannot be lit');
  }
  for (const id of snapshot.openDoors) fail(!doors.some((door) => door.id === id), `Unknown saved door: ${id}`);
  for (const id of snapshot.collectedKeys) fail(!keys.some((key) => key.id === id), `Unknown saved key: ${id}`);
  for (const id of snapshot.inventory) fail(!snapshot.collectedKeys.includes(id), 'Inventory key was not collected');
  for (const id of snapshot.collectedItems) fail(!items.some((item) => item.id === id), `Unknown saved item: ${id}`);
  for (const id of snapshot.collectedBonusIds) fail(!bonuses.some((bonus) => bonus.id === id), `Unknown saved bonus: ${id}`);
  for (const room of definition.rooms) {
    if (!snapshot.visitedRooms.includes(room.id)) {
      fail([...room.keys, ...room.items, ...room.timeBonuses].some((object) =>
        [...snapshot.collectedKeys, ...snapshot.collectedItems, ...snapshot.collectedBonusIds].includes(object.id)),
      'Objects cannot be collected in unvisited rooms');
    }
  }
  for (const key of keys) {
    fail(snapshot.collectedKeys.includes(key.id) && !snapshot.inventory.includes(key.id)
      && !snapshot.openDoors.includes(key.doorId), 'Consumed key has no open door');
  }
  for (const door of doors) {
    fail(!door.locked && !snapshot.openDoors.includes(door.id), 'An initially open door cannot be locked');
    fail(door.locked && snapshot.openDoors.includes(door.id) && !keys.some((key) =>
      key.doorId === door.id && snapshot.collectedKeys.includes(key.id) && !snapshot.inventory.includes(key.id)),
    'Locked door was opened without consuming a matching key');
  }
  const availableMs = definition.startingTimeMs + bonuses.reduce((total, bonus) =>
    total + (snapshot.collectedBonusIds.includes(bonus.id) ? bonus.bonusMs : 0), 0);
  fail(Math.abs(snapshot.clock.remainingMs + snapshot.clock.elapsedMs - availableMs) > 0.1,
    'Saved time does not match the claimed bonuses');
  const currentRoom = definition.rooms.find((room) => room.id === snapshot.roomId);
  if (!currentRoom) throw new Error('Unknown current room');
  for (const wall of [...currentRoom.walls,
    ...currentRoom.doors.filter((door) => !snapshot.openDoors.includes(door.id)),
    ...(currentRoom.exit && !snapshot.openDoors.includes(currentRoom.exit.id) ? [currentRoom.exit] : [])]) {
    const nearestX = Math.max(wall.x, Math.min(wall.x + wall.width, snapshot.position.x));
    const nearestY = Math.max(wall.y, Math.min(wall.y + wall.height, snapshot.position.y));
    fail(Math.hypot(snapshot.position.x - nearestX, snapshot.position.y - nearestY) < 8.9,
      'Saved player intersects a solid obstacle');
  }
  return snapshot;
}
