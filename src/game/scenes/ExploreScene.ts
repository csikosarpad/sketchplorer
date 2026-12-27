import Phaser from 'phaser';

import type { FlashlightConfiguration, GameBridge, GameViewport } from '../../types';
import { EXPLORER_RADIUS, Explorer } from '../entities/Explorer';
import { GameHud } from '../GameHud';
import { RoomNavigator } from '../navigation';
import { ROOM_BOUNDS, ROOM_CIRCLES, ROOM_RECTANGLES } from '../roomGeometry';

const VIEWPORT: GameViewport = {
  width: 1280,
  height: 720,
};

const FLASHLIGHT: FlashlightConfiguration = {
  origin: { x: VIEWPORT.width / 2, y: VIEWPORT.height / 2 },
  radius: 560,
  color: 0xfff1c4,
  intensity: 1.65,
  innerAngle: Phaser.Math.DegToRad(26),
  outerAngle: Phaser.Math.DegToRad(46),
};

const LIGHT_FLICKER_RATE = 4.8;
const LIGHT_FLICKER_DEPTH = 0.025;

export class ExploreScene extends Phaser.Scene {
  private explorer: Explorer | undefined;
  private flashlight: Phaser.GameObjects.Light | undefined;
  private hud: GameHud | undefined;
  private navigator: RoomNavigator | undefined;
  private paused = false;
  private elapsedSeconds = 0;
  private unsubscribeBridge: (() => void) | undefined;

  public constructor(private readonly bridge: GameBridge) {
    super('ExploreScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.physics.world.setBounds(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.width, ROOM_BOUNDS.height);
    const explorer = new Explorer(this, FLASHLIGHT.origin.x, FLASHLIGHT.origin.y);
    this.explorer = explorer;
    this.createRoom(explorer);
    this.navigator = new RoomNavigator({
      bounds: ROOM_BOUNDS,
      rectangles: ROOM_RECTANGLES,
      circles: ROOM_CIRCLES,
    }, EXPLORER_RADIUS);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);

    this.flashlight = this.lights.addConeLight(
      FLASHLIGHT.origin.x,
      FLASHLIGHT.origin.y,
      FLASHLIGHT.radius,
      FLASHLIGHT.color,
      FLASHLIGHT.intensity,
      0,
      FLASHLIGHT.innerAngle,
      FLASHLIGHT.outerAngle,
    );

    this.unsubscribeBridge = this.bridge.subscribeFlashlight((enabled) => {
      this.flashlight?.setVisible(enabled);
    });

    const parent = this.game.canvas.parentElement;
    if (!parent) {
      throw new Error('Unable to attach the game HUD');
    }
    this.hud = new GameHud(parent, this.togglePause, () => this.scene.restart());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (!this.explorer || !this.flashlight) {
      return;
    }

    if (this.explorer.update(delta)) {
      this.hud?.setNavigationError(false);
    }
    this.flashlight.setPosition(this.explorer.x, this.explorer.y);
    if (!this.flashlight.visible) {
      return;
    }

    const pointer = this.input.activePointer;
    const rotation = Math.atan2(
      pointer.worldY - this.explorer.y,
      pointer.worldX - this.explorer.x,
    );

    this.elapsedSeconds += delta / 1000;
    this.flashlight.setConeRotation(rotation);
    this.flashlight.setIntensity(
      FLASHLIGHT.intensity +
        Math.sin(this.elapsedSeconds * LIGHT_FLICKER_RATE) *
          LIGHT_FLICKER_DEPTH,
    );
  }

  private createRoom(explorer: Explorer): void {
    const room = this.add.graphics();
    room
      .fillStyle(0x202936, 1)
      .fillRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(12, 0x3a4556, 1)
      .strokeRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(3, 0x59677b, 0.55);

    for (let x = 120; x < VIEWPORT.width - 80; x += 96) {
      room.lineBetween(x, 40, x, VIEWPORT.height - 40);
    }

    for (let y = 120; y < VIEWPORT.height - 80; y += 96) {
      room.lineBetween(40, y, VIEWPORT.width - 40, y);
    }

    room.fillStyle(0x111720, 1);
    for (const obstacle of ROOM_RECTANGLES) {
      room.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      const body = this.physics.add.staticBody(
        obstacle.x, obstacle.y, obstacle.width, obstacle.height,
      );
      this.physics.add.collider(explorer.body, body);
    }

    for (const { x, y, radius } of ROOM_CIRCLES) {
      room.fillCircle(x, y, radius);
      const body = this.physics.add.staticBody(x - radius, y - radius);
      body.setCircle(radius);
      this.physics.add.collider(explorer.body, body);
    }
    room.setLighting(true);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.wasTouch || pointer.button !== 0 || !this.explorer || !this.navigator) {
      return;
    }
    pointer.updateWorldPoint(this.cameras.main);
    const path = this.navigator.findPath(
      { x: this.explorer.x, y: this.explorer.y },
      { x: pointer.worldX, y: pointer.worldY },
    );
    if (path) {
      this.explorer.setPath(path);
    } else {
      this.explorer.cancelPath();
    }
    this.hud?.setNavigationError(path === null);
  }

  private handleShutdown(): void {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.unsubscribeBridge?.();
    this.unsubscribeBridge = undefined;
    this.hud?.destroy();
    this.hud = undefined;
    this.flashlight = undefined;
    this.explorer = undefined;
    this.navigator = undefined;
    this.paused = false;
    this.elapsedSeconds = 0;
  }

  private readonly togglePause = (): void => {
    this.paused = !this.paused;
    this.explorer?.body.setVelocity(0, 0);
    this.input.keyboard?.resetKeys();
    if (this.paused) {
      this.scene.pause();
    } else {
      this.scene.resume();
    }
    this.hud?.setPaused(this.paused);
  };
}
