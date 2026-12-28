import { z } from 'zod';

export const SPRITE_KINDS = ['key', 'scroll', 'potion', 'chest', 'light-switch', 'explorer', 'gate', 'wall'] as const;

export const spriteAppearanceSchema = z.strictObject({
  sprite: z.enum(SPRITE_KINDS),
  tint: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  litTint: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export type SpriteAppearance = z.infer<typeof spriteAppearanceSchema>;
export type SpriteKind = SpriteAppearance['sprite'];

interface SpriteProfile {
  readonly frame: string;
  readonly activeFrame?: string;
  readonly width: number;
  readonly height: number;
  readonly tint: number;
}

export const SPRITE_PROFILES: Readonly<Record<SpriteKind, SpriteProfile>> = {
  key: { frame: 'key', width: 36, height: 36, tint: 0xffffff },
  scroll: { frame: 'scroll', width: 40, height: 40, tint: 0xffffff },
  potion: { frame: 'potion', width: 36, height: 36, tint: 0xffffff },
  chest: { frame: 'chest', width: 40, height: 40, tint: 0xffffff },
  'light-switch': { frame: 'switch-off', activeFrame: 'switch-on', width: 36, height: 48, tint: 0xffffff },
  explorer: { frame: 'explorer', width: 48, height: 64, tint: 0xd4b889 },
  gate: { frame: 'gate-closed', activeFrame: 'gate-open', width: 60, height: 40, tint: 0xffffff },
  wall: { frame: 'wall', width: 128, height: 80, tint: 0xffffff },
};
