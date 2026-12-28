import Phaser from 'phaser';

import type { FlashlightConfiguration, GameBridge, GameConfig, GameViewport } from '@/types';
import { EXPLORER_RADIUS, Explorer } from '@/game/entities/Explorer';
import { FlashlightSystem } from '@/game/FlashlightSystem';
import { GameHud } from '@/game/GameHud';
import { GameMap } from '@/game/GameMap';
import { RoomNavigator } from '@/game/navigation';
import { ROOM_BOUNDS, type TestRoomDefinition } from '@/types/roomGeometry';
import { Mission } from '@/game/Mission';
import type { MissionDefinition, MissionOutcome, MissionRoom } from '@/types/mission';
import { STARTER_ART, createGateSprite, createStarterSprite, createWallSprite } from '@/game/StarterArt';
import { MissionClock } from '@/game/MissionClock';
import { MissionSaveStore } from '@/game/MissionSaveStore';
import type { MissionSnapshot } from '@/types/missionSnapshot';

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
  private map: GameMap | undefined;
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
  private roomSprites: Phaser.GameObjects.GameObject[] = [];
  private artFailed = false;
  private clock: MissionClock | undefined;
  private readonly saves = new MissionSaveStore();
  private autoSaveSnapshot: MissionSnapshot | undefined;
  private ended: MissionOutcome | null = null;
  private hidden = false;
  private skipNextDelta = false;
  private motionPreference: MediaQueryList | undefined;
  private flashlightEnabled = true;
  private readonly missionDefinition: MissionDefinition | null;
  private readonly testRoomDefinition: TestRoomDefinition | null;

  public constructor(
    private readonly bridge: GameBridge,
    private readonly config: GameConfig,
    definition: MissionDefinition | TestRoomDefinition,
    private readonly onMissionComplete?: (result: MissionOutcome) => void,
    private readonly onArtError?: () => void,
    private readonly initialSnapshot?: MissionSnapshot,
  ) {
    super('ExploreScene');
    this.missionDefinition = 'rooms' in definition ? definition : null;
    this.testRoomDefinition = 'rectangles' in definition ? definition : null;
  }

  public create(): void {
    this.artFailed = false;
    if (!this.textures.exists(STARTER_ART)) {
      this.handleArtError();
      return;
    }
    this.cameras.main.setBackgroundColor(0x020309);
    this.lights.enable().setAmbientColor(0x030409);

    this.ended = null;
    this.mission = this.missionDefinition ? new Mission(this.missionDefinition, this.initialSnapshot) : undefined;
    this.clock = this.missionDefinition
      ? new MissionClock(this.missionDefinition.startingTimeMs, this.initialSnapshot?.clock) : undefined;
    this.physics.world.setBounds(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.width, ROOM_BOUNDS.height);
    const spawn = this.initialSnapshot?.position ?? this.mission?.room.spawn ?? this.testRoomDefinition?.spawn;
    if (!spawn) throw new Error('No validated player spawn');
    const explorer = new Explorer(this, spawn.x, spawn.y);
    this.explorer = explorer;
    this.createRoom(explorer);
    this.physicsWorld = this.physics.world;
    this.physicsWorld.on(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, this.handleWorldBounds, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);

    this.flashlight = new FlashlightSystem(this.lights, FLASHLIGHT);
    this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.flashlight.setReducedMotion(this.motionPreference.matches);
    this.motionPreference.addEventListener('change', this.handleMotionPreference);

    this.unsubscribeBridge = this.bridge.subscribeFlashlight((enabled) => {
      this.flashlightEnabled = enabled;
      this.flashlight?.setEnabled(enabled);
      this.hud?.setFlashlightEnabled(enabled);
    });
    if (this.initialSnapshot) this.restoreLight(this.initialSnapshot);

    const parent = this.game.canvas.parentElement;
    if (!parent) {
      throw new Error('Unable to attach the game HUD');
    }
    this.game.canvas.tabIndex = 0;
    this.map = this.mission && this.missionDefinition
      ? new GameMap(parent, this.missionDefinition, this.mission, this.closeMap, this.saveMission) : undefined;
    this.hud = new GameHud(parent, this.togglePause, () => this.scene.restart(), !!this.mission,
      this.saveMission, this.mission ? this.openMap : undefined);
    this.hud.setFlashlightEnabled(this.flashlightEnabled);
    this.updateMissionHud();
    if (this.mission) this.autoSaveSnapshot = this.makeSnapshot();
    this.paused = !!this.initialSnapshot;
    this.hidden = document.hidden;
    this.skipNextDelta = false;
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('keydown', this.handleMapKey);
    this.applyPauseState();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (!this.explorer || !this.flashlight || this.ended || this.paused || this.hidden || this.map?.isOpen) {
      return;
    }
    if (this.skipNextDelta) {
      delta = 0;
      this.skipNextDelta = false;
    }
    this.clock?.update(delta, true);
    if (this.clock?.isExpired) {
      this.endMission('timeout');
      return;
    }

    if (this.explorer.update(delta)) {
      this.hud?.setNavigationError(false);
    }
    this.updateMission();
    if (this.ended) return;
    this.flashlight.setCritical(this.clock?.isCritical ?? false);
    if (this.clock) this.hud?.setClock(this.clock.remainingMs, this.clock.isCritical, this.clock.elapsedMs);
    this.flashlight.update(
      this.explorer.x, this.explorer.y, this.aimX, this.aimY, delta,
    );
  }

  private createRoom(explorer: Explorer): void {
    const lit = this.mission?.litRooms.has(this.mission.room.id) ?? false;
    const room = this.add.graphics();
    this.roomGraphics = room;
    room
      .fillStyle(0x202936, 1)
      .fillRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80);
    if (!this.mission) {
      room.lineStyle(18, 0x3a4556, 1)
        .strokeRect(40, 40, VIEWPORT.width - 80, VIEWPORT.height - 80);
    }
    room.lineStyle(3, 0x59677b, 0.55);

    for (let x = 120; x < VIEWPORT.width - 80; x += 96) {
      room.lineBetween(x, 40, x, VIEWPORT.height - 40);
    }

    for (let y = 120; y < VIEWPORT.height - 80; y += 96) {
      room.lineBetween(40, y, VIEWPORT.width - 40, y);
    }

    room.fillStyle(0x455267, 1);
    const definition = this.mission?.room ?? this.testRoomDefinition;
    if (!definition) throw new Error('No validated room geometry');
    const rectangles = 'walls' in definition
      ? [...definition.walls, ...definition.doors
        .filter((door) => !this.mission?.openDoors.has(door.id)),
        ...(definition.exit && !this.mission?.openDoors.has(definition.exit.id)
          ? [definition.exit] : [])]
      : definition.rectangles;
    const circles = 'circles' in definition ? definition.circles : [];
    for (const obstacle of rectangles) {
      if (!this.mission) room.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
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
      this.lights.setAmbientColor(lit ? 0x777777 : 0x030409);
      const border: MissionRoom['walls'] = [
        { x: 31, y: 31, width: 1218, height: 18 },
        { x: 31, y: 671, width: 1218, height: 18 },
        { x: 31, y: 49, width: 18, height: 622 },
        { x: 1231, y: 49, width: 18, height: 622 },
      ];
      for (const wall of [...border, ...this.mission.room.walls]) {
        this.roomSprites.push(createWallSprite(this, wall,
          wall.appearance ?? this.mission.room.wallAppearance, lit));
      }
      explorer.setAppearance(this.missionDefinition?.explorerAppearance, lit);
      for (const key of this.mission.room.keys) {
        if (!this.mission.collectedKeys.has(key.id)) {
          this.roomSprites.push(createStarterSprite(this, key.position.x, key.position.y,
            'key', key.appearance, lit));
        }
      }
      for (const door of this.mission.room.doors) {
        this.roomSprites.push(createGateSprite(this, door, this.mission.openDoors.has(door.id), lit));
        if (!this.mission.openDoors.has(door.id) && this.mission.canEnterDoor(door.id)) this.markGateReady(door);
      }
      for (const bonus of this.mission.room.timeBonuses) {
        if (!this.mission.collectedBonusIds.has(bonus.id)) {
          this.roomSprites.push(createStarterSprite(this, bonus.position.x, bonus.position.y,
            'potion', bonus.appearance, lit));
        }
      }
      for (const lightSwitch of this.mission.room.switches) {
        this.roomSprites.push(createStarterSprite(this, lightSwitch.position.x, lightSwitch.position.y,
          'light-switch', lightSwitch.appearance, lit));
      }
      for (const item of this.mission.room.items) {
        if (!this.mission.collectedItems.has(item.id)) {
          this.roomSprites.push(createStarterSprite(this, item.position.x, item.position.y,
            item.kind === 'objective' ? 'scroll' : 'potion', item.appearance, lit));
        }
      }
      const exit = this.mission.room.exit;
      if (exit) {
        this.roomSprites.push(createGateSprite(this, exit, this.mission.openDoors.has(exit.id), lit));
        if (!this.mission.openDoors.has(exit.id) && this.mission.canEnterExit()) this.markGateReady(exit);
      }
    }
    room.setLighting(true);
    if (this.config.pointerMovement === 'pathfinding') {
      const navigationRectangles = this.mission
        ? [...this.mission.room.walls, ...this.mission.room.doors
          .filter((door) => !this.mission?.canEnterDoor(door.id)),
          ...(this.mission.room.exit && !this.mission.canEnterExit() ? [this.mission.room.exit] : [])]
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
    let changedRoom = false;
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
    for (const bonus of mission.room.timeBonuses) {
      if (Math.hypot(explorer.x - bonus.position.x, explorer.y - bonus.position.y) <= EXPLORER_RADIUS + 12) {
        const amount = mission.collectBonus(bonus.id);
        if (amount) {
          this.clock?.addBonus(amount);
          this.hud?.setTimeBonus(amount);
          changed = true;
        }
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
          changedRoom = true;
          break;
        }
      }
    }
    const exit = mission.room.exit;
    if (exit) {
      const nearestX = Phaser.Math.Clamp(explorer.x, exit.x, exit.x + exit.width);
      const nearestY = Phaser.Math.Clamp(explorer.y, exit.y, exit.y + exit.height);
      if (Math.hypot(explorer.x - nearestX, explorer.y - nearestY) <= EXPLORER_RADIUS + 1) {
        changed = mission.openExit() || changed;
      }
      if (Math.hypot(explorer.x - nearestX, explorer.y - nearestY) <= EXPLORER_RADIUS) {
        const result = mission.completeAtExit();
        if (result) {
          if (changed) this.refreshRoom(explorer);
          this.endMission(result);
          return;
        }
      }
    }
    if (changed) this.refreshRoom(explorer);
    if (changedRoom) this.autoSaveSnapshot = this.makeSnapshot();
  }

  private markGateReady(gate: { x: number; y: number; width: number; height: number }): void {
    this.roomSprites.push(this.add.graphics().lineStyle(1, 0x69dcb4, 0.65)
      .strokeRect(gate.x - 8, gate.y - 4, gate.width + 16, gate.height + 8).setDepth(1));
  }

  private refreshRoom(explorer: Explorer): void {
    for (const collider of this.roomColliders) collider.destroy();
    for (const body of this.roomBodies) body.destroy();
    for (const sprite of this.roomSprites) sprite.destroy();
    this.roomColliders = [];
    this.roomBodies = [];
    this.roomSprites = [];
    this.roomGraphics?.destroy();
    this.createRoom(explorer);
    this.hud?.setNavigationError(false);
    this.updateMissionHud();
  }

  private updateMissionHud(): void {
    if (this.mission) {
      this.hud?.setMissionStatus(this.mission.roomNumber, this.mission.roomCount,
        this.mission.visitedRooms.size, this.mission.inventory.size, this.mission.openDoors.size);
      this.hud?.setMissionObjectives(this.mission.objectivesCollected, this.mission.objectiveCount,
        this.mission.treasuresCollected, this.mission.treasureCount,
        this.mission.litRooms.has(this.mission.room.id));
      this.hud?.setGateReady(this.mission.room.doors.some((door) =>
        !this.mission?.openDoors.has(door.id) && this.mission?.canEnterDoor(door.id))
        || (!!this.mission.room.exit && !this.mission.openDoors.has(this.mission.room.exit.id)
          && this.mission.canEnterExit()));
      if (this.clock) this.hud?.setClock(this.clock.remainingMs, this.clock.isCritical, this.clock.elapsedMs);
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.paused || this.hidden || this.ended || this.map?.isOpen) return;
    if (pointer.event.target === this.game.canvas) this.game.canvas.focus({ preventScroll: true });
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
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('keydown', this.handleMapKey);
    this.motionPreference?.removeEventListener('change', this.handleMotionPreference);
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
    this.map?.destroy();
    this.map = undefined;
    this.flashlight = undefined;
    this.explorer = undefined;
    this.navigator = undefined;
    this.mission = undefined;
    this.roomGraphics = undefined;
    this.roomBodies = [];
    this.roomColliders = [];
    this.roomSprites = [];
    this.paused = false;
    this.clock = undefined;
    this.autoSaveSnapshot = undefined;
  }

  private handleArtError(file?: Phaser.Loader.File): void {
    if (this.artFailed) return;
    this.artFailed = true;
    console.error('Unable to load starter artwork:', file?.key ?? STARTER_ART,
      file?.src ?? 'Atlas image decoding failed');
    this.onArtError?.();
  }

  private readonly togglePause = (): void => {
    if (this.ended) return;
    this.paused = !this.paused;
    this.applyPauseState();
  };

  private applyPauseState(): void {
    this.explorer?.body.setVelocity(0, 0);
    this.input.keyboard?.resetKeys();
    if (this.paused || this.hidden || this.map?.isOpen) {
      this.physics.world.pause();
      this.scene.pause();
    } else {
      this.physics.world.resume();
      this.scene.resume();
    }
    this.hud?.setPaused(this.paused || this.hidden || !!this.map?.isOpen);
  }

  private readonly openMap = (): void => {
    if (!this.map || this.ended || this.map.isOpen) return;
    this.map.show();
    this.applyPauseState();
  };

  private readonly closeMap = (): void => {
    if (!this.map?.isOpen) return;
    this.map.hide();
    this.skipNextDelta = true;
    this.applyPauseState();
  };

  private readonly handleMapKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab' || event.shiftKey || event.repeat || event.ctrlKey || event.altKey
      || event.metaKey || !this.map || this.map.isOpen || this.ended) return;
    if (event.target instanceof HTMLElement
      && event.target.closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    this.openMap();
  };

  private readonly handleVisibility = (): void => {
    this.hidden = document.hidden;
    if (!this.hidden) this.skipNextDelta = true;
    if (!this.ended) this.applyPauseState();
  };

  private readonly handleMotionPreference = (event: MediaQueryListEvent): void => {
    this.flashlight?.setReducedMotion(event.matches);
  };

  private makeSnapshot(): MissionSnapshot {
    if (!this.mission || !this.missionDefinition || !this.clock || !this.explorer || !this.flashlight) {
      throw new Error('No active mission to snapshot');
    }
    return {
      version: 1, missionId: this.missionDefinition.id, definitionSignature: JSON.stringify(this.missionDefinition),
      ...this.mission.snapshotState(),
      position: { x: this.explorer.x, y: this.explorer.y }, clock: this.clock.snapshot(),
      light: { type: 'flashlight', ...this.flashlight.snapshot(), aim: { x: this.aimX, y: this.aimY } },
    };
  }

  private readonly saveMission = (): void => {
    try {
      if (!this.missionDefinition || this.ended) throw new Error('Saving is unavailable outside an active mission');
      this.saves.save(this.makeSnapshot(), this.missionDefinition);
      this.hud?.setSaveFeedback('saved');
      this.map?.setSaveFeedback('saved');
    } catch (error: unknown) {
      console.error('Unable to save mission:', error);
      this.hud?.setSaveFeedback('failed');
      this.map?.setSaveFeedback('failed');
    }
  };

  private restoreLight(snapshot: MissionSnapshot): void {
    this.aimX = snapshot.light.aim.x;
    this.aimY = snapshot.light.aim.y;
    this.bridge.setFlashlightEnabled(snapshot.light.enabled);
    this.flashlight?.restore(snapshot.light);
    this.flashlight?.setCritical(snapshot.clock.remainingMs <= 15000);
    this.flashlight?.update(snapshot.position.x, snapshot.position.y, this.aimX, this.aimY, 0);
  }

  public retry(): void {
    if (!this.missionDefinition || !this.autoSaveSnapshot || !this.explorer || !this.flashlight
      || this.ended !== 'timeout') throw new Error('Retry is unavailable');
    const snapshot = this.saves.load(this.missionDefinition) ?? this.autoSaveSnapshot;
    const parent = this.game.canvas.parentElement;
    if (!parent) throw new Error('Unable to attach the restored mission HUD');
    this.mission = new Mission(this.missionDefinition, snapshot);
    this.clock = new MissionClock(this.missionDefinition.startingTimeMs, snapshot.clock);
    this.ended = null;
    this.explorer.cancelPath();
    this.explorer.body.reset(snapshot.position.x, snapshot.position.y);
    this.restoreLight(snapshot);
    this.map?.destroy();
    this.map = new GameMap(parent, this.missionDefinition, this.mission, this.closeMap, this.saveMission);
    this.hud = new GameHud(parent, this.togglePause, () => this.scene.restart(), true,
      this.saveMission, this.openMap);
    this.hud.setFlashlightEnabled(this.flashlightEnabled);
    this.refreshRoom(this.explorer);
    this.paused = true;
    this.applyPauseState();
  }

  private endMission(outcome: MissionOutcome): void {
    this.ended = outcome;
    this.explorer?.cancelPath();
    this.input.keyboard?.resetKeys();
    this.physics.world.pause();
    this.scene.pause();
    this.hud?.destroy();
    this.hud = undefined;
    this.map?.destroy();
    this.map = undefined;
    this.onMissionComplete?.(outcome);
  }
}
