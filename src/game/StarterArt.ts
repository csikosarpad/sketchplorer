import type Phaser from 'phaser';

import atlas from '@/assets/sprites/starter-art.json';
import imageUrl from '@/assets/sprites/starter-art.png';
import { SPRITE_PROFILES, type SpriteAppearance, type SpriteKind } from '@/types/spriteAppearance';
import type { MissionRoom } from '@/types/mission';

export const STARTER_ART = 'starter-art';

export function preloadStarterArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists(STARTER_ART)) {
    scene.load.atlas(STARTER_ART, imageUrl, atlas);
  }
}

export function applySpriteAppearance(
  sprite: Phaser.GameObjects.Sprite,
  fallback: SpriteKind,
  appearance: SpriteAppearance | undefined,
  lit: boolean,
  active = lit,
): void {
  const profile = SPRITE_PROFILES[appearance?.sprite ?? fallback];
  const frame = active && profile.activeFrame ? profile.activeFrame : profile.frame;
  sprite.setTexture(STARTER_ART, frame);
  const scale = Math.min(profile.width / sprite.width, profile.height / sprite.height);
  sprite.setScale(scale);
  sprite.setTint(spriteTint(fallback, appearance, lit));
}

function spriteTint(fallback: SpriteKind, appearance: SpriteAppearance | undefined, lit: boolean): number {
  const color = lit ? appearance?.litTint ?? appearance?.tint : appearance?.tint;
  return color ? Number.parseInt(color.slice(1), 16) : SPRITE_PROFILES[appearance?.sprite ?? fallback].tint;
}

export function createStarterSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  fallback: SpriteKind,
  appearance: SpriteAppearance | undefined,
  lit: boolean,
): Phaser.GameObjects.Sprite {
  const sprite = scene.add.sprite(x, y, STARTER_ART).setLighting(true).setDepth(1);
  applySpriteAppearance(sprite, fallback, appearance, lit);
  return sprite;
}

export function createGateSprite(
  scene: Phaser.Scene,
  gate: MissionRoom['doors'][number] | NonNullable<MissionRoom['exit']>,
  open: boolean,
  lit: boolean,
): Phaser.GameObjects.Sprite {
  const sprite = scene.add.sprite(gate.x + gate.width / 2, gate.y + gate.height / 2, STARTER_ART)
    .setLighting(true).setDepth(1);
  applySpriteAppearance(sprite, 'gate', gate.appearance, lit, open);
  sprite.setScale(Math.max(gate.width, gate.height) / sprite.width);
  if (gate.height > gate.width) sprite.setRotation(Math.PI / 2);
  return sprite;
}

export function createWallSprite(
  scene: Phaser.Scene,
  wall: MissionRoom['walls'][number],
  appearance: SpriteAppearance | undefined,
  lit: boolean,
): Phaser.GameObjects.TileSprite {
  const profile = SPRITE_PROFILES[appearance?.sprite ?? 'wall'];
  const frame = scene.textures.getFrame(STARTER_ART, profile.frame);
  if (!frame) throw new Error(`Missing wall frame: ${profile.frame}`);
  const vertical = wall.height > wall.width;
  const length = Math.max(wall.width, wall.height);
  const thickness = Math.min(wall.width, wall.height);
  const sprite = scene.add.tileSprite(wall.x + wall.width / 2, wall.y + wall.height / 2,
    length, thickness, STARTER_ART, profile.frame)
    .setTileScale(thickness / frame.realHeight).setLighting(true)
    .setTint(spriteTint('wall', appearance, lit));
  if (vertical) sprite.setRotation(Math.PI / 2);
  return sprite;
}
