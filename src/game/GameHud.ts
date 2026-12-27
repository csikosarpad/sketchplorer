import { getMessages, resolveLocale } from '../locales';
import './hud.css';

export class GameHud {
  private readonly element = document.createElement('div');
  private readonly pauseButton = document.createElement('button');
  private readonly restartButton = document.createElement('button');
  private readonly status = document.createElement('span');
  private paused = false;
  private navigationError = false;

  public constructor(
    parent: HTMLElement,
    togglePause: () => void,
    restart: () => void,
  ) {
    this.element.className = 'game-hud';
    const controls = document.createElement('div');
    controls.className = 'game-hud-controls';
    this.pauseButton.type = 'button';
    this.restartButton.type = 'button';
    this.status.setAttribute('role', 'status');
    this.pauseButton.addEventListener('click', togglePause);
    this.restartButton.addEventListener('click', restart);
    controls.append(this.status, this.pauseButton, this.restartButton);
    this.element.append(controls);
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
  };
}
