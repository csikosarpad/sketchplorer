import { z } from 'zod';

import { spriteAppearanceSchema } from './spriteAppearance';
import { roomPointSchema as pointSchema, roomRectangleSchema } from './roomGeometry';

const rectangleSchema = roomRectangleSchema.safeExtend({
  appearance: spriteAppearanceSchema.optional(),
});
const idSchema = z.string().min(1);

export const missionSchema = z.strictObject({
  id: idSchema,
  startRoomId: idSchema,
  startingTimeMs: z.number().int().positive(),
  explorerAppearance: spriteAppearanceSchema.optional(),
  rooms: z.array(z.strictObject({
    id: idSchema,
    mapPosition: z.strictObject({
      x: z.number().int().min(-100).max(100),
      y: z.number().int().min(-100).max(100),
    }),
    spawn: pointSchema,
    wallAppearance: spriteAppearanceSchema.optional(),
    timeBonuses: z.array(z.strictObject({
      id: idSchema, position: pointSchema, bonusMs: z.number().int().positive(),
      appearance: spriteAppearanceSchema.optional(),
    })),
    walls: z.array(rectangleSchema),
    switches: z.array(z.strictObject({
      id: idSchema, position: pointSchema, appearance: spriteAppearanceSchema.optional(),
    })),
    items: z.array(z.strictObject({
      id: idSchema,
      kind: z.enum(['objective', 'treasure']),
      position: pointSchema,
      appearance: spriteAppearanceSchema.optional(),
    })),
    exit: rectangleSchema.safeExtend({ id: idSchema, locked: z.boolean() }).nullable(),
    keys: z.array(z.strictObject({
      id: idSchema,
      doorId: idSchema,
      position: pointSchema,
      appearance: spriteAppearanceSchema.optional(),
    })),
    doors: z.array(rectangleSchema.safeExtend({
      id: idSchema,
      targetRoomId: idSchema,
      arrival: pointSchema,
      locked: z.boolean(),
    })),
  })).min(2),
}).superRefine((mission, context) => {
  const issue = (message: string) => context.addIssue({ code: 'custom', message });
  const roomIds = new Set(mission.rooms.map((room) => room.id));
  if (roomIds.size !== mission.rooms.length) issue('Room IDs must be unique');
  if (!roomIds.has(mission.startRoomId)) issue('Start room does not exist');
  if (new Set(mission.rooms.map((room) => `${room.mapPosition.x},${room.mapPosition.y}`)).size
    !== mission.rooms.length) issue('Room map positions must be unique');
  const keyIds = new Set<string>();
  const objectIds = new Set<string>();
  let objectives = 0;
  let exits = 0;
  const doorIds = new Set(mission.rooms.flatMap((room) => room.doors.map((door) => door.id)));
  for (const room of mission.rooms) {
    for (const object of [...room.keys, ...room.switches, ...room.items, ...room.timeBonuses]) {
      if (objectIds.has(object.id)) issue('Object IDs must be globally unique');
      objectIds.add(object.id);
    }
    objectives += room.items.filter((item) => item.kind === 'objective').length;
    if (room.exit) exits += 1;
    if (room.exit && doorIds.has(room.exit.id)) issue('Exit ID must not reuse a connection ID');
    const localDoors = room.exit ? [...room.doors, room.exit] : room.doors;
    if (new Set(room.doors.map((door) => door.id)).size !== room.doors.length) {
      issue('Door IDs must be unique within a room');
    }
    for (const key of room.keys) {
      if (keyIds.has(key.id)) issue('Key IDs must be globally unique');
      keyIds.add(key.id);
      if (!localDoors.some((door) => door.id === key.doorId)) {
        issue('A key must reference a door or exit in its room');
      }
    }
    if (localDoors.some((door) => door.locked)
      && !room.keys.some((key) => localDoors.some((door) => door.locked && door.id === key.doorId))) {
      issue('A room with locked doors must contain a matching key');
    }
  }
  if (objectives === 0) issue('A mission must contain a mandatory objective');
  if (!Number.isSafeInteger(mission.startingTimeMs + mission.rooms.reduce((total, room) =>
    total + room.timeBonuses.reduce((sum, bonus) => sum + bonus.bonusMs, 0), 0))) {
    issue('Total mission time must be a safe integer');
  }
  if (exits !== 1) issue('A mission must contain exactly one exit');
  for (const id of doorIds) {
    const pair = mission.rooms.flatMap((room) => room.doors
      .filter((door) => door.id === id).map((door) => ({ room, door })));
    if (pair.length !== 2 || pair[0].room.id === pair[1].room.id
      || pair[0].door.targetRoomId !== pair[1].room.id
      || pair[1].door.targetRoomId !== pair[0].room.id
      || pair[0].door.locked !== pair[1].door.locked) {
      issue(`Door ${id} must define a reciprocal connection with matching lock state`);
    }
  }
});

export type MissionDefinition = z.infer<typeof missionSchema>;
export type MissionRoom = MissionDefinition['rooms'][number];
export type MissionResult = 'partial' | 'full';
export type MissionOutcome = MissionResult | 'timeout';
export type MissionGateState = 'locked' | 'unlockable' | 'open';
