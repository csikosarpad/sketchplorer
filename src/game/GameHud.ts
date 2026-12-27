import { getMessages, resolveLocale } from '@/locales';
import './hud.css';

export class GameHud {
  private readonly element = document.createElement('div');
  private readonly pauseButton = document.createElement('button');
  private readonly restartButton = document.createElement('button');
  private readonly status = document.createElement('span');
  private readonly missionStatus = document.createElement('span');
  private readonly objectives = document.createElement('span');
  private missionValues: readonly number[] | undefined;
  private objectiveValues: readonly number[] | undefined;
  private roomLit = false;
  private paused = false;
  private navigationError = false;

  public constructor(
    parent: HTMLElement,
    togglePause: () => void,
    restart: () => void,
    mission = false,
  ) {
    this.element.className = 'game-hud';
    const controls = document.createElement('div');
    controls.className = 'game-hud-controls';
    this.pauseButton.type = 'button';
    this.restartButton.type = 'button';
    this.restartButton.hidden = mission;
    this.status.setAttribute('role', 'status');
    this.missionStatus.className = 'mission-status';
    this.objectives.className = 'mission-objectives';
    this.pauseButton.addEventListener('click', togglePause);
    this.restartButton.addEventListener('click', restart);
    controls.append(this.missionStatus, this.status, this.pauseButton, this.restartButton);
    this.element.append(controls);
    this.element.append(this.objectives);
    parent.append(this.element);
    window.addEventListener('languagechange', this.updateLabels);
    this.updateLabels();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.updateLabels();
  }

  public setNavigationError(error: boolean): void {
    if (this.navigationError !== error) {
      this.navigationError = error;
      this.updateLabels();
    }
  }

  public setMissionStatus(room: number, total: number, visited: number, keys: number, doors: number): void {
    this.missionValues = [room, total, visited, keys, doors];
    this.updateLabels();
  }

  public setMissionObjectives(objectives: number, objectiveTotal: number,
    treasures: number, treasureTotal: number, roomLit: boolean): void {
    this.objectiveValues = [objectives, objectiveTotal, treasures, treasureTotal];
    this.roomLit = roomLit;
    this.updateLabels();
  }

  public destroy(): void {
    window.removeEventListener('languagechange', this.updateLabels);
    this.element.remove();
  }

  private readonly updateLabels = (): void => {
    const locale = resolveLocale(navigator.languages);
    const messages = getMessages(locale);
    this.element.lang = locale;
    this.pauseButton.textContent = this.paused ? messages.resume : messages.pause;
    this.restartButton.textContent = messages.restart;
    this.status.textContent = this.paused
      ? messages.paused
      : this.navigationError ? messages.navigationUnavailable : '';
    const values = this.missionValues;
    if (values) {
      this.missionStatus.textContent = ['room', 'total', 'visited', 'keys', 'doors']
        .reduce((text, key, index) => text.replace(`{${key}}`, String(values[index])),
          messages.missionStatus);
    }
    const objectiveValues = this.objectiveValues;
    if (objectiveValues) {
      this.objectives.textContent = ['objectives', 'objectiveTotal', 'treasures', 'treasureTotal']
        .reduce((text, key, index) => text.replace(`{${key}}`, String(objectiveValues[index])),
          messages.missionObjectives)
        .replace('{light}', this.roomLit ? messages.lightOn : messages.lightOff);
    }
  };
}
