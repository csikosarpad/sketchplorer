import Phaser from 'phaser';

import type { FlashlightConfiguration, GameBridge, GameConfig, GameViewport } from '@/types';
import { EXPLORER_RADIUS, Explorer } from '@/game/entities/Explorer';
import { FlashlightSystem } from '@/game/FlashlightSystem';
import { GameHud } from '@/game/GameHud';
import { RoomNavigator } from '@/game/navigation';
import { ROOM_BOUNDS, ROOM_CIRCLES, ROOM_RECTANGLES } from '@/game/roomGeometry';

const VIEWPORT: GameViewport = {
  width: 1280,
  height: 720,
};

const FLASHLIGHT: FlashlightConfiguration = {
  origin: { x: VIEWPORT.width / 2, y: VIEWPORT.height / 2 },
  radius: 240,
  color: 0xfff1c4,
  intensity: 1.65,
  innerAngle: Phaser.Math.DegToRad(26),
  outerAngle: Phaser.Math.DegToRad(45),
};

export class ExploreScene extends Phaser.Scene {
  private explorer: Explorer | undefined;
  private flashlight: FlashlightSystem | undefined;
  private hud: GameHud | undefined;
  private physicsWorld: Phaser.Physics.Arcade.World | undefined;
  private navigator: RoomNavigator | undefined;
  private paused = false;
  private aimX = 0;
  private aimY = 0;
  private unsubscribeBridge: (() => void) | undefined;

  public constructor(private readonly bridge: GameBridge, private readonly config: GameConfig) {
    super('ExploreScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.physics.world.setBounds(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.width, ROOM_BOUNDS.height);
    const explorer = new Explorer(this, FLASHLIGHT.origin.x, FLASHLIGHT.origin.y);
    this.explorer = explorer;
    this.createRoom(explorer);
    if (this.config.pointerMovement === 'pathfinding') {
      this.navigator = new RoomNavigator({
        bounds: ROOM_BOUNDS,
        rectangles: ROOM_RECTANGLES,
        circles: ROOM_CIRCLES,
      }, EXPLORER_RADIUS);
    }
    this.physicsWorld = this.physics.world;
    this.physicsWorld.on(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, this.handleWorldBounds, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);

    this.flashlight = new FlashlightSystem(this.lights, FLASHLIGHT);

    this.unsubscribeBridge = this.bridge.subscribeFlashlight((enabled) => {
      this.flashlight?.setEnabled(enabled);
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
    this.flashlight.update(
      this.explorer.x, this.explorer.y, this.aimX, this.aimY, delta,
    );
  }

  private createRoom(explorer: Explorer): void {
    const room = this.add.graphics();
    room
      .fillStyle(0x202936, 1)
      .fillRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(18, 0x3a4556, 1)
      .strokeRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80)
      .lineStyle(3, 0x59677b, 0.55);

    for (let x = 120; x < VIEWPORT.width - 80; x += 96) {
      room.lineBetween(x, 40, x, VIEWPORT.height - 40);
    }

    for (let y = 120; y < VIEWPORT.height - 80; y += 96) {
      room.lineBetween(40, y, VIEWPORT.width - 40, y);
    }

    room.fillStyle(0x455267, 1);
    for (const obstacle of ROOM_RECTANGLES) {
      room.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      const body = this.physics.add.staticBody(
        obstacle.x, obstacle.y, obstacle.width, obstacle.height,
      );
      this.physics.add.collider(explorer.body, body, () => {
        if (this.config.pointerMovement === 'stop-at-obstacle') explorer.stopAtObstacle(body);
      });
    }

    for (const { x, y, radius } of ROOM_CIRCLES) {
      room.fillCircle(x, y, radius);
      const body = this.physics.add.staticBody(x - radius, y - radius);
      body.setCircle(radius);
      this.physics.add.collider(explorer.body, body, () => {
        if (this.config.pointerMovement === 'stop-at-obstacle') explorer.stopAtObstacle(body);
      });
    }
    room.setLighting(true);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.updateAim(pointer);
    if ((!pointer.wasTouch && pointer.button !== 0) || !this.explorer) {
      return;
    }
    const destination = { x: pointer.worldX, y: pointer.worldY };
    if (this.navigator) {
      const path = this.navigator.findPath({ x: this.explorer.x, y: this.explorer.y }, destination);
      if (path) {
        this.explorer.setPath(path);
      } else {
        this.explorer.cancelPath();
      }
      this.hud?.setNavigationError(path === null);
    } else {
      this.explorer.setDestination(destination);
    }
  }

  private handleWorldBounds(body: Phaser.Physics.Arcade.Body): void {
    if (this.config.pointerMovement === 'stop-at-obstacle' && body === this.explorer?.body) {
      this.explorer.stopAtObstacle();
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.event.target === this.game.canvas) {
      this.updateAim(pointer);
    }
  }

  private updateAim(pointer: Phaser.Input.Pointer): void {
    pointer.updateWorldPoint(this.cameras.main);
    this.aimX = pointer.worldX;
    this.aimY = pointer.worldY;
  }

  private handleShutdown(): void {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.physicsWorld?.off(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, this.handleWorldBounds, this);
    this.physicsWorld = undefined;
    this.unsubscribeBridge?.();
    this.unsubscribeBridge = undefined;
    this.hud?.destroy();
    this.hud = undefined;
    this.flashlight = undefined;
    this.explorer = undefined;
    this.navigator = undefined;
    this.paused = false;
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
