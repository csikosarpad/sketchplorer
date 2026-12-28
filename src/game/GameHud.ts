import { getMessages, resolveLocale } from '@/locales';
import './hud.css';

export class GameHud {
  private readonly element = document.createElement('div');
  private readonly pauseButton = document.createElement('button');
  private readonly restartButton = document.createElement('button');
  private readonly status = document.createElement('span');
  private readonly missionStatus = document.createElement('span');
  private readonly objectives = document.createElement('span');
  private readonly clock = document.createElement('span');
  private readonly saveButton = document.createElement('button');
  private clockSeconds: number | undefined;
  private saveFeedback: 'saved' | 'failed' | undefined;
  private gateReady = false;
  private bonusSeconds: number | undefined;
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
    save?: () => void,
  ) {
    this.element.className = 'game-hud';
    const controls = document.createElement('div');
    controls.className = 'game-hud-controls';
    this.pauseButton.type = 'button';
    this.restartButton.type = 'button';
    this.restartButton.hidden = mission;
    this.saveButton.type = 'button';
    this.saveButton.hidden = !mission;
    if (save) this.saveButton.addEventListener('click', save);
    this.clock.className = 'mission-clock';
    this.clock.hidden = !mission;
    this.clock.setAttribute('role', 'timer');
    this.status.setAttribute('role', 'status');
    this.missionStatus.className = 'mission-status';
    this.objectives.className = 'mission-objectives';
    this.pauseButton.addEventListener('click', togglePause);
    this.restartButton.addEventListener('click', restart);
    controls.append(this.clock, this.missionStatus, this.status, this.pauseButton, this.saveButton, this.restartButton);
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

  public setClock(remainingMs: number, critical: boolean, elapsedMs: number): void {
    const seconds = Math.ceil(remainingMs / 1000);
    if (seconds !== this.clockSeconds) {
      this.clockSeconds = seconds;
      this.updateLabels();
    }
    this.clock.classList.toggle('critical', critical);
    if (critical) this.clock.style.setProperty('--clock-pulse', String(0.8 + Math.sin(elapsedMs / 1000 * 3.8) * 0.2));
  }

  public setSaveFeedback(feedback: 'saved' | 'failed'): void {
    this.saveFeedback = feedback;
    this.updateLabels();
  }

  public setTimeBonus(milliseconds: number): void {
    this.bonusSeconds = milliseconds / 1000;
    this.saveFeedback = undefined;
    this.updateLabels();
  }

  public setGateReady(ready: boolean): void {
    this.gateReady = ready;
    this.updateLabels();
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
    this.saveButton.textContent = messages.saveMission;
    if (this.clockSeconds !== undefined) {
      const time = `${Math.floor(this.clockSeconds / 60).toString().padStart(2, '0')}:${(this.clockSeconds % 60)
        .toString().padStart(2, '0')}`;
      this.clock.textContent = messages.missionTime.replace('{time}', time);
    }
    const feedback = this.saveFeedback === 'failed' ? messages.saveFailed
      : this.saveFeedback === 'saved' ? messages.missionSaved
        : this.bonusSeconds !== undefined ? messages.timeBonus.replace('{seconds}', String(this.bonusSeconds))
          : this.gateReady ? messages.gateReady : '';
    this.status.textContent = this.paused
      ? [messages.paused, feedback].filter(Boolean).join(' · ')
      : this.navigationError ? messages.navigationUnavailable : feedback;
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
