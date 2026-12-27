import Phaser from 'phaser';

import type { FlashlightConfiguration, GameBridge, GameConfig, GameViewport } from '@/types';
import { EXPLORER_RADIUS, Explorer } from '@/game/entities/Explorer';
import { FlashlightSystem } from '@/game/FlashlightSystem';
import { GameHud } from '@/game/GameHud';
import { RoomNavigator } from '@/game/navigation';
import { ROOM_BOUNDS, ROOM_CIRCLES, ROOM_RECTANGLES } from '@/game/roomGeometry';
import { Mission } from '@/game/Mission';
import type { MissionDefinition, MissionResult } from '@/types/mission';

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
  private mission: Mission | undefined;
  private roomGraphics: Phaser.GameObjects.Graphics | undefined;
  private roomBodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private roomColliders: Phaser.Physics.Arcade.Collider[] = [];

  public constructor(
    private readonly bridge: GameBridge,
    private readonly config: GameConfig,
    private readonly missionDefinition: MissionDefinition | null = null,
    private readonly onMissionComplete?: (result: MissionResult) => void,
  ) {
    super('ExploreScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.mission = this.missionDefinition ? new Mission(this.missionDefinition) : undefined;
    this.physics.world.setBounds(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.width, ROOM_BOUNDS.height);
    const spawn = this.mission?.room.spawn ?? FLASHLIGHT.origin;
    const explorer = new Explorer(this, spawn.x, spawn.y);
    this.explorer = explorer;
    this.createRoom(explorer);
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
    this.hud = new GameHud(parent, this.togglePause, () => this.scene.restart(), !!this.mission);
    this.updateMissionHud();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (!this.explorer || !this.flashlight || this.mission?.result) {
      return;
    }

    if (this.explorer.update(delta)) {
      this.hud?.setNavigationError(false);
    }
    this.updateMission();
    if (this.mission?.result) return;
    this.flashlight.update(
      this.explorer.x, this.explorer.y, this.aimX, this.aimY, delta,
    );
  }

  private createRoom(explorer: Explorer): void {
    const room = this.add.graphics();
    this.roomGraphics = room;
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
    const rectangles = this.mission
      ? [...this.mission.room.walls, ...this.mission.room.doors
        .filter((door) => !this.mission?.openDoors.has(door.id))]
      : ROOM_RECTANGLES;
    const circles = this.mission ? [] : ROOM_CIRCLES;
    for (const obstacle of rectangles) {
      room.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      const body = this.physics.add.staticBody(
        obstacle.x, obstacle.y, obstacle.width, obstacle.height,
      );
      this.roomBodies.push(body);
      this.roomColliders.push(this.physics.add.collider(explorer.body, body, () => {
        if (this.config.pointerMovement === 'stop-at-obstacle') explorer.stopAtObstacle(body);
      }));
    }

    for (const { x, y, radius } of circles) {
      room.fillCircle(x, y, radius);
      const body = this.physics.add.staticBody(x - radius, y - radius);
      body.setCircle(radius);
      this.roomBodies.push(body);
      this.roomColliders.push(this.physics.add.collider(explorer.body, body, () => {
        if (this.config.pointerMovement === 'stop-at-obstacle') explorer.stopAtObstacle(body);
      }));
    }
    if (this.mission) {
      const lit = this.mission.litRooms.has(this.mission.room.id);
      this.lights.setAmbientColor(lit ? 0x777777 : 0x030409);
      for (const key of this.mission.room.keys) {
        if (!this.mission.collectedKeys.has(key.id)) {
          room.fillStyle(0xffdb42).fillCircle(key.position.x, key.position.y, 12);
        }
      }
      for (const door of this.mission.room.doors) {
        room.lineStyle(3, this.mission.openDoors.has(door.id) ? 0x49e2da : 0xff8760)
          .strokeRect(door.x, door.y, door.width, door.height);
      }
      for (const lightSwitch of this.mission.room.switches) {
        room.fillStyle(lit ? 0x69ff95 : 0x26894a)
          .fillRect(lightSwitch.position.x - 12, lightSwitch.position.y - 12, 24, 24)
          .lineStyle(2, 0xffffff).strokeRect(
            lightSwitch.position.x - 12, lightSwitch.position.y - 12, 24, 24,
          );
      }
      for (const item of this.mission.room.items) {
        if (!this.mission.collectedItems.has(item.id)) {
          room.fillStyle(item.kind === 'objective' ? 0xb47aff : 0xffc740)
            .fillRect(item.position.x - 12, item.position.y - 12, 24, 24);
        }
      }
      const exit = this.mission.room.exit;
      if (exit) {
        room.lineStyle(4, this.mission.objectivesCollected === this.mission.objectiveCount
          ? 0x49e2da : 0x526475).strokeRect(exit.x, exit.y, exit.width, exit.height);
      }
    }
    room.setLighting(true);
    if (this.config.pointerMovement === 'pathfinding') {
      const navigationRectangles = this.mission
        ? [...this.mission.room.walls, ...this.mission.room.doors
          .filter((door) => !this.mission?.canEnterDoor(door.id))]
        : rectangles;
      this.navigator = new RoomNavigator({
        bounds: ROOM_BOUNDS, rectangles: navigationRectangles, circles,
      }, EXPLORER_RADIUS);
    }
  }

  private updateMission(): void {
    const mission = this.mission;
    const explorer = this.explorer;
    if (!mission || !explorer) return;
    let changed = false;
    for (const key of mission.room.keys) {
      if (!mission.collectedKeys.has(key.id)
        && Math.hypot(explorer.x - key.position.x, explorer.y - key.position.y) <= EXPLORER_RADIUS + 12) {
        changed = mission.collectKey(key.id) || changed;
      }
    }
    for (const lightSwitch of mission.room.switches) {
      if (Math.hypot(explorer.x - lightSwitch.position.x, explorer.y - lightSwitch.position.y)
        <= EXPLORER_RADIUS + 12) {
        changed = mission.activateSwitch(lightSwitch.id) || changed;
      }
    }
    for (const item of mission.room.items) {
      if (!mission.collectedItems.has(item.id)
        && Math.hypot(explorer.x - item.position.x, explorer.y - item.position.y) <= EXPLORER_RADIUS + 12) {
        changed = mission.collectItem(item.id) || changed;
      }
    }
    for (const door of mission.room.doors) {
      const nearestX = Phaser.Math.Clamp(explorer.x, door.x, door.x + door.width);
      const nearestY = Phaser.Math.Clamp(explorer.y, door.y, door.y + door.height);
      if (Math.hypot(explorer.x - nearestX, explorer.y - nearestY) <= EXPLORER_RADIUS + 1) {
        const arrival = mission.enterDoor(door.id);
        if (arrival) {
          explorer.cancelPath();
          explorer.body.reset(arrival.x, arrival.y);
          this.input.keyboard?.resetKeys();
          changed = true;
          break;
        }
      }
    }
    const exit = mission.room.exit;
    if (exit) {
      const nearestX = Phaser.Math.Clamp(explorer.x, exit.x, exit.x + exit.width);
      const nearestY = Phaser.Math.Clamp(explorer.y, exit.y, exit.y + exit.height);
      if (Math.hypot(explorer.x - nearestX, explorer.y - nearestY) <= EXPLORER_RADIUS) {
        const result = mission.completeAtExit();
        if (result) {
          explorer.cancelPath();
          this.input.keyboard?.resetKeys();
          this.physics.world.pause();
          this.scene.pause();
          this.hud?.destroy();
          this.hud = undefined;
          this.onMissionComplete?.(result);
          return;
        }
      }
    }
    if (changed) {
      for (const collider of this.roomColliders) collider.destroy();
      for (const body of this.roomBodies) body.destroy();
      this.roomColliders = [];
      this.roomBodies = [];
      this.roomGraphics?.destroy();
      this.createRoom(explorer);
      this.hud?.setNavigationError(false);
      this.updateMissionHud();
    }
  }

  private updateMissionHud(): void {
    if (this.mission) {
      this.hud?.setMissionStatus(this.mission.roomNumber, this.mission.roomCount,
        this.mission.visitedRooms.size, this.mission.inventory.size, this.mission.openDoors.size);
      this.hud?.setMissionObjectives(this.mission.objectivesCollected, this.mission.objectiveCount,
        this.mission.treasuresCollected, this.mission.treasureCount,
        this.mission.litRooms.has(this.mission.room.id));
    }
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
    this.mission = undefined;
    this.roomGraphics = undefined;
    this.roomBodies = [];
    this.roomColliders = [];
    this.paused = false;
  }

  private readonly togglePause = (): void => {
    if (this.mission?.result) return;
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
