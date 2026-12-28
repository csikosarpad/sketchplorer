import type { MissionDefinition } from '@/types/mission';
import { migrateMissionSnapshot, validateMissionSnapshot, type MissionSnapshot } from '@/types/missionSnapshot';

export class MissionSaveStore {
  public constructor(private readonly storage?: Pick<Storage, 'getItem' | 'setItem'>) {}

  public load(definition: MissionDefinition): MissionSnapshot | null {
    const raw = (this.storage ?? localStorage).getItem(`sketchplorer-mission:${definition.id}`);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    return migrateMissionSnapshot(value, definition);
  }

  public save(snapshot: MissionSnapshot, definition: MissionDefinition): void {
    const validated = validateMissionSnapshot(snapshot, definition);
    (this.storage ?? localStorage).setItem(`sketchplorer-mission:${definition.id}`, JSON.stringify(validated));
  }
}
