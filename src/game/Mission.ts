import type { MissionDefinition, MissionResult, MissionRoom } from '@/types/mission';
import type { Point2D } from '@/types';

export class Mission {
  public readonly collectedKeys = new Set<string>();
  public readonly inventory = new Set<string>();
  public readonly openDoors = new Set<string>();
  public readonly visitedRooms = new Set<string>();
  public readonly litRooms = new Set<string>();
  public readonly collectedItems = new Set<string>();
  public room: MissionRoom;
  private readonly objectiveIds: string[];
  private readonly treasureIds: string[];
  private outcome: MissionResult | null = null;

  public constructor(private readonly definition: MissionDefinition) {
    this.room = this.getRoom(definition.startRoomId);
    const items = definition.rooms.flatMap((room) => room.items);
    this.objectiveIds = items.filter((item) => item.kind === 'objective').map((item) => item.id);
    this.treasureIds = items.filter((item) => item.kind === 'treasure').map((item) => item.id);
    this.visitedRooms.add(this.room.id);
    for (const room of definition.rooms) {
      for (const door of room.doors) {
        if (!door.locked) this.openDoors.add(door.id);
      }
    }
  }

  public get roomNumber(): number {
    return this.definition.rooms.indexOf(this.room) + 1;
  }

  public get roomCount(): number {
    return this.definition.rooms.length;
  }

  public get result(): MissionResult | null {
    return this.outcome;
  }

  public get objectivesCollected(): number {
    return this.objectiveIds.filter((id) => this.collectedItems.has(id)).length;
  }

  public get objectiveCount(): number {
    return this.objectiveIds.length;
  }

  public get treasuresCollected(): number {
    return this.treasureIds.filter((id) => this.collectedItems.has(id)).length;
  }

  public get treasureCount(): number {
    return this.treasureIds.length;
  }

  public activateSwitch(id: string): boolean {
    if (!this.room.switches.some((lightSwitch) => lightSwitch.id === id)) {
      throw new Error(`Unknown switch: ${id}`);
    }
    if (this.outcome || this.litRooms.has(this.room.id)) return false;
    this.litRooms.add(this.room.id);
    return true;
  }

  public collectItem(id: string): boolean {
    if (!this.room.items.some((item) => item.id === id)) throw new Error(`Unknown item: ${id}`);
    if (this.outcome || this.collectedItems.has(id)) return false;
    this.collectedItems.add(id);
    return true;
  }

  public completeAtExit(): MissionResult | null {
    if (!this.room.exit || this.objectivesCollected !== this.objectiveCount) return null;
    this.outcome ??= this.treasuresCollected === this.treasureCount ? 'full' : 'partial';
    return this.outcome;
  }

  public collectKey(id: string): boolean {
    if (!this.room.keys.some((key) => key.id === id)) throw new Error(`Unknown key: ${id}`);
    if (this.outcome || this.collectedKeys.has(id)) return false;
    this.collectedKeys.add(id);
    this.inventory.add(id);
    return true;
  }

  public enterDoor(id: string): Point2D | null {
    const door = this.room.doors.find((candidate) => candidate.id === id);
    if (!door) throw new Error(`Unknown door: ${id}`);
    if (this.outcome) return null;
    if (!this.openDoors.has(id)) {
      const key = this.findDoorKey(id);
      if (!key) return null;
      this.inventory.delete(key.id);
      this.openDoors.add(id);
    }
    this.room = this.getRoom(door.targetRoomId);
    this.visitedRooms.add(this.room.id);
    return door.arrival;
  }

  public canEnterDoor(id: string): boolean {
    if (!this.room.doors.some((door) => door.id === id)) throw new Error(`Unknown door: ${id}`);
    return !this.outcome && (this.openDoors.has(id) || this.findDoorKey(id) !== undefined);
  }

  private findDoorKey(id: string): MissionRoom['keys'][number] | undefined {
    return this.room.keys.find((key) => key.doorId === id && this.inventory.has(key.id));
  }

  private getRoom(id: string): MissionRoom {
    const room = this.definition.rooms.find((candidate) => candidate.id === id);
    if (!room) throw new Error(`Unknown room: ${id}`);
    return room;
  }
}
