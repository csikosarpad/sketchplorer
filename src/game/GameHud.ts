import { getMessages, resolveLocale } from '@/locales';
import './hud.css';

const ICON_PATHS = {
  key: 'M14 9a5 5 0 1 1-10 0a5 5 0 0 1 10 0ZM12 13l8 8m-5-5 3-3m0 6 3-3',
  scroll: 'M7 4h12v14H7V4ZM7 4H4a2 2 0 0 0 0 4h3m12 6h2v4a2 2 0 0 1-2 2H8a2 2 0 0 1-1-2m3-10h6m-6 3h6m-6 3h4',
  treasure: 'M3 11V8a9 9 0 0 1 18 0v3M3 11h18v9H3v-9Zm0 4h18M10 11v6h4v-6',
  flashlight: 'm4 15 8-8 5 5-8 8-5-5Zm8-8 2-4 7 7-4 2M18 2l-1 3m5 1-3 1m3 6-3-1',
  clock: 'M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0ZM12 6v6l4 2',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16',
};

function createIcon(name: keyof typeof ICON_PATHS): SVGSVGElement {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  const path = document.createElementNS(icon.namespaceURI, 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.6');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.append(path);
  return icon;
}

export class GameHud {
  private readonly element = document.createElement('div');
  private readonly pauseButton = document.createElement('button');
  private readonly restartButton = document.createElement('button');
  private readonly status = document.createElement('span');
  private readonly missionStatus = document.createElement('span');
  private readonly objectives = document.createElement('span');
  private readonly clock = document.createElement('span');
  private readonly saveButton = document.createElement('button');
  private readonly mapButton = document.createElement('button');
  private readonly roomLabel = document.createElement('span');
  private readonly keyCounter = document.createElement('span');
  private readonly relicCounter = document.createElement('span');
  private readonly treasureCounter = document.createElement('span');
  private readonly keyValue = document.createElement('span');
  private readonly relicValue = document.createElement('span');
  private readonly treasureValue = document.createElement('span');
  private readonly clockValue = document.createElement('span');
  private readonly lightIndicator = document.createElement('span');
  private readonly instructions = document.createElement('span');
  private readonly missionMode: boolean;
  private flashlightEnabled = true;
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
    openMap?: () => void,
  ) {
    this.element.className = 'game-hud';
    this.missionMode = mission;
    const header = document.createElement('div');
    header.className = 'game-hud-header';
    const inventory = document.createElement('div');
    inventory.className = 'game-hud-inventory';
    const controls = document.createElement('div');
    controls.className = 'game-hud-controls';
    this.roomLabel.className = 'hud-room hud-frame';
    this.roomLabel.setAttribute('aria-hidden', String(mission));
    for (const [counter, value, icon] of [
      [this.keyCounter, this.keyValue, 'key'],
      [this.relicCounter, this.relicValue, 'scroll'],
      [this.treasureCounter, this.treasureValue, 'treasure'],
    ] as const) {
      counter.className = `hud-counter hud-${icon}`;
      counter.hidden = !mission;
      counter.setAttribute('aria-hidden', 'true');
      counter.append(createIcon(icon), value);
    }
    this.lightIndicator.className = 'hud-counter hud-flashlight';
    this.lightIndicator.setAttribute('role', 'img');
    this.lightIndicator.append(createIcon('flashlight'));
    this.pauseButton.type = 'button';
    this.restartButton.type = 'button';
    this.restartButton.hidden = mission;
    this.saveButton.type = 'button';
    this.saveButton.hidden = !mission;
    if (save) this.saveButton.addEventListener('click', save);
    this.mapButton.type = 'button';
    this.mapButton.className = 'hud-map';
    this.mapButton.hidden = !mission || !openMap;
    this.mapButton.append(createIcon('map'));
    if (openMap) this.mapButton.addEventListener('click', openMap);
    this.clock.className = 'mission-clock hud-counter hud-frame';
    this.clock.hidden = !mission;
    this.clock.setAttribute('role', 'timer');
    this.clock.append(createIcon('clock'), this.clockValue);
    this.status.setAttribute('role', 'status');
    this.missionStatus.className = 'mission-status hud-accessible-summary';
    this.objectives.className = 'mission-objectives hud-accessible-summary';
    this.instructions.className = 'hud-instructions';
    this.pauseButton.addEventListener('click', togglePause);
    this.restartButton.addEventListener('click', restart);
    inventory.append(this.roomLabel, this.keyCounter, this.relicCounter, this.treasureCounter,
      this.lightIndicator, this.clock);
    controls.append(this.mapButton, this.saveButton, this.pauseButton, this.restartButton);
    header.append(inventory, controls);
    const footer = document.createElement('div');
    footer.className = 'game-hud-footer';
    footer.append(this.status, this.instructions);
    this.element.append(header, this.missionStatus, this.objectives, footer);
    parent.append(this.element);
    window.addEventListener('languagechange', this.updateLabels);
    this.updateLabels();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.updateLabels();
  }

  public setFlashlightEnabled(enabled: boolean): void {
    this.flashlightEnabled = enabled;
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
    this.mapButton.setAttribute('aria-label', messages.openMap);
    this.mapButton.title = messages.openMap;
    this.instructions.textContent = messages.hudMovement;
    this.roomLabel.textContent = messages.hudTestRoom;
    this.keyCounter.title = messages.hudKeys;
    this.relicCounter.title = messages.hudRelics;
    this.treasureCounter.title = messages.hudTreasure;
    const lightLabel = messages.hudFlashlight.replace('{state}',
      this.flashlightEnabled ? messages.lightOn : messages.lightOff);
    this.lightIndicator.setAttribute('aria-label', lightLabel);
    this.lightIndicator.title = lightLabel;
    this.lightIndicator.classList.toggle('light-off', !this.flashlightEnabled);
    if (this.clockSeconds !== undefined) {
      const time = `${Math.floor(this.clockSeconds / 60).toString().padStart(2, '0')}:${(this.clockSeconds % 60)
        .toString().padStart(2, '0')}`;
      this.clockValue.textContent = messages.missionTime.replace('{time}', time);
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
      this.roomLabel.textContent = messages.hudRoom.replace('{room}', String(values[0]))
        .replace('{total}', String(values[1]));
      this.keyValue.textContent = `x${values[3]}`;
      this.missionStatus.textContent = ['room', 'total', 'visited', 'keys', 'doors']
        .reduce((text, key, index) => text.replace(`{${key}}`, String(values[index])),
          messages.missionStatus);
    }
    const objectiveValues = this.objectiveValues;
    if (objectiveValues) {
      this.relicValue.textContent = `${objectiveValues[0]}/${objectiveValues[1]}`;
      this.treasureValue.textContent = `${objectiveValues[2]}/${objectiveValues[3]}`;
      this.objectives.textContent = ['objectives', 'objectiveTotal', 'treasures', 'treasureTotal']
        .reduce((text, key, index) => text.replace(`{${key}}`, String(objectiveValues[index])),
          messages.missionObjectives)
        .replace('{light}', this.roomLit ? messages.lightOn : messages.lightOff);
    }
    if (!this.missionMode) this.roomLabel.textContent = messages.hudTestRoom;
  };
}
