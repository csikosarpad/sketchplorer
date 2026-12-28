import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameMap } from './GameMap';
import { Mission } from './Mission';
import { missionSchema } from '@/types/mission';
import data from '../../public/levels/first-mission.json';

describe('GameMap', () => {
  let map: GameMap | undefined;

  beforeEach(() => {
    document.body.replaceChildren();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
  });

  afterEach(() => {
    map?.destroy();
    vi.restoreAllMocks();
  });

  it('draws only visited floorplans and unknown-neighbor hints without revealing objects', () => {
    const definition = missionSchema.parse(data);
    const mission = new Mission(definition);
    map = new GameMap(document.body, definition, mission, vi.fn(), vi.fn());
    map.show();
    expect(document.querySelectorAll('[data-map-room]')).toHaveLength(1);
    expect(document.querySelector('[data-map-room="hall"]')).toBeNull();
    expect(document.querySelector('[data-unknown-for="passage"]')?.textContent).toBe('?');
    expect(document.querySelector('[data-gate-id="passage"]')?.getAttribute('data-state')).toBe('locked');
    expect(document.querySelectorAll('.map-wall')).toHaveLength(2);
    expect(document.querySelector('.game-map')?.textContent).not.toContain('relic');
    expect(mission.visitedRooms.size).toBe(1);
  });

  it('distinguishes unlockable from open and preserves both visited floorplans and lighting', () => {
    const definition = missionSchema.parse(data);
    const mission = new Mission(definition);
    mission.activateSwitch('entry-light');
    mission.collectKey('entry-key');
    map = new GameMap(document.body, definition, mission, vi.fn(), vi.fn());
    map.show();
    expect(document.querySelector('[data-gate-id="passage"]')?.getAttribute('data-state')).toBe('unlockable');
    expect(mission.openDoors.size).toBe(0);
    map.hide();
    mission.enterDoor('passage');
    map.show();
    expect(document.querySelectorAll('[data-gate-id="passage"][data-state="open"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-map-room]')).toHaveLength(2);
    expect(document.querySelector('[data-map-room="entry"]')?.classList.contains('lit')).toBe(true);
    expect(document.querySelector('[data-map-room="hall"]')?.classList.contains('current')).toBe(true);
    expect(document.querySelector('[data-unknown-for]')).toBeNull();
    expect(() => mission.getGateState('entry', 'mission-exit')).toThrow('Unknown gate');
  });

  it('keeps focus in the dialog, supports save/close, and localizes without replacing controls', () => {
    const definition = missionSchema.parse(data);
    const save = vi.fn();
    const close = vi.fn(() => map?.hide());
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    map = new GameMap(document.body, definition, new Mission(definition), close, save);
    map.show();
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.game-map button')];
    const saveButton = buttons[0];
    const closeButton = buttons[1];
    expect(document.activeElement).toBe(closeButton);
    closeButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(saveButton);
    const browserShortcut = new KeyboardEvent('keydown', {
      key: 'Tab', ctrlKey: true, bubbles: true, cancelable: true,
    });
    expect(saveButton.dispatchEvent(browserShortcut)).toBe(true);
    expect(document.activeElement).toBe(saveButton);
    saveButton.click();
    expect(save).toHaveBeenCalledOnce();
    map.setSaveFeedback('failed');
    expect(document.querySelector('.game-map [role="status"]')?.textContent)
      .toContain('Your previous save has not been replaced.');
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['hu-HU']);
    window.dispatchEvent(new Event('languagechange'));
    expect(document.querySelector('.game-map h2')?.textContent).toBe('Küldetéstérkép');
    expect(document.querySelector('.game-map button')).toBe(saveButton);
    expect(saveButton.textContent).toBe('Küldetés mentése');
    saveButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(close).toHaveBeenCalledOnce();
    expect(map.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    map.destroy();
    window.dispatchEvent(new Event('languagechange'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
