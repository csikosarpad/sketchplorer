import { z } from 'zod';

export const ROOM_BOUNDS = { x: 49, y: 49, width: 1182, height: 622 };

export const roomPointSchema = z.strictObject({
  x: z.number().min(58).max(1222),
  y: z.number().min(58).max(662),
});

export const roomRectangleSchema = z.strictObject({
  x: z.number().min(ROOM_BOUNDS.x),
  y: z.number().min(ROOM_BOUNDS.y),
  width: z.number().positive(),
  height: z.number().positive(),
}).refine((rectangle) => rectangle.x + rectangle.width <= ROOM_BOUNDS.x + ROOM_BOUNDS.width
  && rectangle.y + rectangle.height <= ROOM_BOUNDS.y + ROOM_BOUNDS.height,
  'Rectangle must fit inside the room');

const circleSchema = z.strictObject({
  x: z.number(),
  y: z.number(),
  radius: z.number().positive(),
}).refine((circle) => circle.x - circle.radius >= ROOM_BOUNDS.x
  && circle.y - circle.radius >= ROOM_BOUNDS.y
  && circle.x + circle.radius <= ROOM_BOUNDS.x + ROOM_BOUNDS.width
  && circle.y + circle.radius <= ROOM_BOUNDS.y + ROOM_BOUNDS.height,
  'Circle must fit inside the room');

export const testRoomSchema = z.strictObject({
  id: z.string().min(1),
  spawn: roomPointSchema,
  rectangles: z.array(roomRectangleSchema),
  circles: z.array(circleSchema),
}).superRefine((room, context) => {
  const overlapsRectangle = room.rectangles.some((rectangle) => {
    const x = Math.max(rectangle.x, Math.min(room.spawn.x, rectangle.x + rectangle.width));
    const y = Math.max(rectangle.y, Math.min(room.spawn.y, rectangle.y + rectangle.height));
    return Math.hypot(room.spawn.x - x, room.spawn.y - y) < 9;
  });
  const overlapsCircle = room.circles.some((circle) =>
    Math.hypot(room.spawn.x - circle.x, room.spawn.y - circle.y) < circle.radius + 9);
  if (overlapsRectangle || overlapsCircle) {
    context.addIssue({ code: 'custom', path: ['spawn'], message: 'Spawn must not overlap an obstacle' });
  }
});

export type TestRoomDefinition = z.infer<typeof testRoomSchema>;
