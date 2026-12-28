import { z } from 'zod';

export const gameConfigSchema = z.strictObject({
  pointerMovement: z.enum(['stop-at-obstacle', 'pathfinding']),
});

export type GameConfig = z.infer<typeof gameConfigSchema>;
