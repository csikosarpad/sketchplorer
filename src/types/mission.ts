import { z } from 'zod';

const pointSchema = z.strictObject({
  x: z.number().min(58).max(1222),
  y: z.number().min(58).max(662),
});
const rectangleSchema = z.strictObject({
  x: z.number().min(49),
  y: z.number().min(49),
  width: z.number().positive(),
  height: z.number().positive(),
}).refine((rectangle) => rectangle.x + rectangle.width <= 1231
  && rectangle.y + rectangle.height <= 671, 'Rectangle must fit inside the room');
const idSchema = z.string().min(1);

export const missionSchema = z.strictObject({
  id: idSchema,
  startRoomId: idSchema,
  rooms: z.array(z.strictObject({
    id: idSchema,
    spawn: pointSchema,
    walls: z.array(rectangleSchema),
    keys: z.array(z.strictObject({
      id: idSchema,
      doorId: idSchema,
      position: pointSchema,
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
  const keyIds = new Set<string>();
  const doorIds = new Set(mission.rooms.flatMap((room) => room.doors.map((door) => door.id)));
  for (const room of mission.rooms) {
    if (new Set(room.doors.map((door) => door.id)).size !== room.doors.length) {
      issue('Door IDs must be unique within a room');
    }
    for (const key of room.keys) {
      if (keyIds.has(key.id)) issue('Key IDs must be globally unique');
      keyIds.add(key.id);
      if (!room.doors.some((door) => door.id === key.doorId)) {
        issue('A key must reference a door in its room');
      }
    }
    if (room.doors.some((door) => door.locked)
      && !room.keys.some((key) => room.doors.some((door) => door.locked && door.id === key.doorId))) {
      issue('A room with locked doors must contain a matching key');
    }
  }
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
