import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameHud } from './GameHud';

describe('GameHud', () => {
  let hud: GameHud | undefined;

  beforeEach(() => {
    document.body.replaceChildren();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
  });

  afterEach(() => {
    hud?.destroy();
    vi.restoreAllMocks();
  });

  it('updates visible inventory counters and preserves their SVGs and accessible summaries', () => {
    hud = new GameHud(document.body, vi.fn(), vi.fn(), true, vi.fn());
    hud.setMissionStatus(2, 4, 2, 1, 1);
    hud.setMissionObjectives(2, 3, 1, 2, false);
    hud.setClock(60000, false, 0);
    const icons = [...document.querySelectorAll('.game-hud svg')];
    expect(document.querySelector('.hud-room')?.textContent).toBe('Room 2/4');
    expect(document.querySelector('.hud-key')?.textContent).toBe('x1');
    expect(document.querySelector('.hud-scroll')?.textContent).toBe('2/3');
    expect(document.querySelector('.hud-treasure')?.textContent).toBe('1/2');
    expect(document.querySelector('.mission-status')?.textContent)
      .toBe('Room 2/4 · Visited: 2 · Keys: 1 · Open doors: 1');
    hud.setMissionStatus(2, 4, 2, 0, 2);
    hud.setClock(15000, true, 45000);
    expect(document.querySelector('.hud-key')?.textContent).toBe('x0');
    expect(document.querySelector('[role="timer"]')?.textContent).toBe('Time: 00:15');
    expect(document.querySelector('[role="timer"]')?.classList.contains('critical')).toBe(true);
    const currentIcons = [...document.querySelectorAll('.game-hud svg')];
    expect(currentIcons).toHaveLength(icons.length);
    icons.forEach((icon, index) => expect(currentIcons[index]).toBe(icon));
  });

  it('localizes the read-only flashlight indicator and HUD without replacing icons', () => {
    hud = new GameHud(document.body, vi.fn(), vi.fn(), true, vi.fn());
    hud.setMissionStatus(1, 2, 1, 0, 0);
    hud.setFlashlightEnabled(false);
    const indicator = document.querySelector('.hud-flashlight');
    expect(indicator?.getAttribute('aria-label')).toBe('Flashlight: Off');
    expect(indicator?.tagName).toBe('SPAN');
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['hu-HU']);
    window.dispatchEvent(new Event('languagechange'));
    expect(document.querySelector('.hud-room')?.textContent).toBe('Szoba 1/2');
    expect(indicator?.getAttribute('aria-label')).toBe('Lámpa: Ki');
    hud.setFlashlightEnabled(true);
    expect(indicator?.getAttribute('aria-label')).toBe('Lámpa: Be');
    expect(indicator?.classList.contains('light-off')).toBe(false);
    hud.destroy();
    window.dispatchEvent(new Event('languagechange'));
    expect(document.querySelector('.game-hud')).toBeNull();
  });

  it('retains pause and save actions when the optional map action is absent', () => {
    const pause = vi.fn();
    const save = vi.fn();
    hud = new GameHud(document.body, pause, vi.fn(), true, save);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.game-hud button')];
    buttons.find((button) => button.textContent === 'Pause')?.click();
    buttons.find((button) => button.textContent === 'Save mission')?.click();
    expect(pause).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();
    expect(buttons.filter((button) => !button.hidden).map((button) => button.textContent))
      .toEqual(['Save mission', 'Pause']);
    hud.setPaused(true);
    hud.setSaveFeedback('failed');
    expect(document.querySelector('[role="status"]')?.textContent)
      .toContain('Paused · Unable to save.');
  });

  it('exposes a localized map action only when a mission supplies it', () => {
    const openMap = vi.fn();
    hud = new GameHud(document.body, vi.fn(), vi.fn(), true, vi.fn(), openMap);
    const button = document.querySelector<HTMLButtonElement>('.hud-map');
    expect(button?.hidden).toBe(false);
    expect(button?.getAttribute('aria-label')).toBe('Map (Tab)');
    button?.click();
    expect(openMap).toHaveBeenCalledOnce();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE']);
    window.dispatchEvent(new Event('languagechange'));
    expect(button?.getAttribute('aria-label')).toBe('Karte (Tab)');
  });
});
