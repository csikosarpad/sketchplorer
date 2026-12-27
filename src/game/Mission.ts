import type { MissionDefinition, MissionRoom } from '@/types/mission';
import type { Point2D } from '@/types';

export class Mission {
  public readonly collectedKeys = new Set<string>();
  public readonly inventory = new Set<string>();
  public readonly openDoors = new Set<string>();
  public readonly visitedRooms = new Set<string>();
  public room: MissionRoom;

  public constructor(private readonly definition: MissionDefinition) {
    this.room = this.getRoom(definition.startRoomId);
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

  public collectKey(id: string): boolean {
    if (!this.room.keys.some((key) => key.id === id)) throw new Error(`Unknown key: ${id}`);
    if (this.collectedKeys.has(id)) return false;
    this.collectedKeys.add(id);
    this.inventory.add(id);
    return true;
  }

  public enterDoor(id: string): Point2D | null {
    const door = this.room.doors.find((candidate) => candidate.id === id);
    if (!door) throw new Error(`Unknown door: ${id}`);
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
    return this.openDoors.has(id) || this.findDoorKey(id) !== undefined;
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
