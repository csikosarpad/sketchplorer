import { getMessages, resolveLocale } from '@/locales';
import type { Messages } from '@/locales/types';
import type { MissionDefinition, MissionGateState, MissionRoom } from '@/types/mission';
import { ROOM_BOUNDS } from '@/types/roomGeometry';
import type { Mission } from './Mission';
import './map.css';

const WIDTH = 1280;
const HEIGHT = 720;
const GAP = 160;

function svg<T extends keyof SVGElementTagNameMap>(
  tag: T, attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[T] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

function origin(room: MissionRoom): { x: number; y: number } {
  return { x: room.mapPosition.x * (WIDTH + GAP), y: room.mapPosition.y * (HEIGHT + GAP) };
}

export class GameMap {
  private readonly element = document.createElement('section');
  private readonly heading = document.createElement('h2');
  private readonly help = document.createElement('p');
  private readonly legend = document.createElement('p');
  private readonly plan = svg('svg', { role: 'img', focusable: 'false' });
  private readonly rooms = document.createElement('ul');
  private readonly closeButton = document.createElement('button');
  private readonly saveButton = document.createElement('button');
  private readonly feedback = document.createElement('p');
  private previousFocus: HTMLElement | null = null;
  private saveFeedback: 'saved' | 'failed' | undefined;

  public constructor(
    private readonly parent: HTMLElement,
    private readonly definition: MissionDefinition,
    private readonly mission: Mission,
    private readonly close: () => void,
    save: () => void,
  ) {
    this.element.className = 'game-map';
    this.element.hidden = true;
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'game-map-title');
    this.element.setAttribute('aria-describedby', 'game-map-help');
    this.heading.id = 'game-map-title';
    this.help.id = 'game-map-help';
    this.plan.classList.add('game-map-plan');
    this.rooms.className = 'game-map-rooms';
    this.feedback.setAttribute('role', 'status');
    this.closeButton.type = 'button';
    this.saveButton.type = 'button';
    this.closeButton.addEventListener('click', close);
    this.saveButton.addEventListener('click', save);
    document.addEventListener('keydown', this.handleKey);
    const header = document.createElement('header');
    const actions = document.createElement('div');
    actions.className = 'game-map-actions';
    actions.append(this.saveButton, this.closeButton);
    header.append(this.heading, actions);
    this.element.append(header, this.help, this.plan, this.rooms, this.legend, this.feedback);
    parent.append(this.element);
    window.addEventListener('languagechange', this.updateLabels);
    this.updateLabels();
  }

  public get isOpen(): boolean {
    return !this.element.hidden;
  }

  public show(): void {
    if (this.isOpen) return;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.saveFeedback = undefined;
    this.element.hidden = false;
    this.updateLabels();
    this.closeButton.focus();
  }

  public hide(): void {
    this.element.hidden = true;
    if (this.previousFocus?.isConnected && this.previousFocus !== document.body) {
      this.previousFocus.focus({ preventScroll: true });
    } else this.parent.querySelector('canvas')?.focus({ preventScroll: true });
    this.previousFocus = null;
  }

  public setSaveFeedback(feedback: 'saved' | 'failed'): void {
    this.saveFeedback = feedback;
    this.updateLabels();
  }

  public destroy(): void {
    window.removeEventListener('languagechange', this.updateLabels);
    document.removeEventListener('keydown', this.handleKey);
    this.element.remove();
  }

  private readonly handleKey = (event: KeyboardEvent): void => {
    if (!this.isOpen || event.ctrlKey || event.altKey || event.metaKey) return;
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      (document.activeElement === this.closeButton ? this.saveButton : this.closeButton).focus();
    }
  };

  private readonly updateLabels = (): void => {
    const locale = resolveLocale(navigator.languages);
    const messages = getMessages(locale);
    this.element.lang = locale;
    this.heading.textContent = messages.mapTitle;
    this.help.textContent = messages.mapInstructions;
    this.plan.setAttribute('aria-label', messages.mapTitle);
    this.closeButton.textContent = messages.closeMap;
    this.saveButton.textContent = messages.saveMission;
    this.legend.textContent = `X ${messages.mapLocked} · + ${messages.mapUnlockable} · / ${messages.mapOpen}`
      + ` · ? ${messages.mapUnknown}`;
    this.feedback.textContent = this.saveFeedback === 'saved' ? messages.missionSaved
      : this.saveFeedback === 'failed' ? messages.saveFailed : '';
    if (this.isOpen) this.render(messages);
  };

  private render(messages: Messages): void {
    const visited = this.definition.rooms.filter((room) => this.mission.visitedRooms.has(room.id));
    if (visited.length === 0) throw new Error('No visited rooms to map');
    const positions = visited.map(origin);
    const left = Math.min(...positions.map((point) => point.x)) - GAP;
    const top = Math.min(...positions.map((point) => point.y)) - GAP;
    const right = Math.max(...positions.map((point) => point.x)) + WIDTH + GAP;
    const bottom = Math.max(...positions.map((point) => point.y)) + HEIGHT + GAP;
    this.plan.setAttribute('viewBox', `${left} ${top} ${right - left} ${bottom - top}`);
    this.plan.replaceChildren();
    this.rooms.replaceChildren();
    const connections = new Set<string>();
    for (const room of visited) {
      const position = origin(room);
      for (const door of room.doors) {
        const target = visited.find((candidate) => candidate.id === door.targetRoomId);
        if (!target || connections.has(door.id)) continue;
        const reciprocal = target.doors.find((candidate) => candidate.id === door.id);
        if (!reciprocal) throw new Error(`Missing reciprocal map door: ${door.id}`);
        const targetPosition = origin(target);
        this.plan.append(svg('line', {
          class: 'map-connection',
          x1: position.x + door.x + door.width / 2, y1: position.y + door.y + door.height / 2,
          x2: targetPosition.x + reciprocal.x + reciprocal.width / 2,
          y2: targetPosition.y + reciprocal.y + reciprocal.height / 2,
        }));
        connections.add(door.id);
      }
    }
    for (const room of visited) {
      const position = origin(room);
      const current = room.id === this.mission.room.id;
      const lit = this.mission.litRooms.has(room.id);
      const name = messages.mapRoom.replace('{room}', String(this.definition.rooms.indexOf(room) + 1));
      const description = [name, current ? messages.mapCurrent : '',
        messages.mapLighting.replace('{state}', lit ? messages.lightOn : messages.lightOff)]
        .filter(Boolean).join(' · ');
      const group = svg('g', {
        'data-map-room': room.id,
        class: `map-room${current ? ' current' : ''}${lit ? ' lit' : ''}`,
        transform: `translate(${position.x} ${position.y})`,
      });
      const title = svg('title');
      title.textContent = description;
      group.append(title, svg('rect', { ...ROOM_BOUNDS, class: 'map-floor' }));
      const label = svg('text', { x: WIDTH / 2, y: 10, 'text-anchor': 'middle', class: 'map-label' });
      label.textContent = `${name}${current ? ' *' : ''}`;
      group.append(label);
      for (const wall of room.walls) {
        group.append(svg('rect', { x: wall.x, y: wall.y, width: wall.width, height: wall.height, class: 'map-wall' }));
      }
      for (const door of room.doors) {
        this.drawGate(group, room, door, messages);
        if (!this.mission.visitedRooms.has(door.targetRoomId)) {
          const x = door.x + door.width / 2;
          const y = door.y + door.height / 2;
          const horizontal = Math.abs(x - WIDTH / 2) >= Math.abs(y - HEIGHT / 2);
          const unknownX = horizontal ? (x > WIDTH / 2 ? WIDTH + 80 : -80) : x;
          const unknownY = horizontal ? y : (y > HEIGHT / 2 ? HEIGHT + 80 : -80);
          group.append(svg('line', {
            class: 'map-connection', x1: x, y1: y, x2: unknownX, y2: unknownY,
          }));
          const marker = svg('text', {
            x: unknownX, y: unknownY, class: 'map-unknown',
            'text-anchor': 'middle', 'dominant-baseline': 'middle',
            'aria-label': messages.mapUnknown, 'data-unknown-for': door.id,
          });
          marker.textContent = '?';
          group.append(marker);
        }
      }
      if (room.exit) this.drawGate(group, room, room.exit, messages);
      this.plan.append(group);
      const item = document.createElement('li');
      item.textContent = description;
      this.rooms.append(item);
    }
  }

  private drawGate(
    group: SVGGElement, room: MissionRoom,
    gate: MissionRoom['doors'][number] | NonNullable<MissionRoom['exit']>, messages: Messages,
  ): void {
    const state: MissionGateState = this.mission.getGateState(room.id, gate.id);
    const label = state === 'open' ? messages.mapOpen
      : state === 'unlockable' ? messages.mapUnlockable : messages.mapLocked;
    const description = (room.exit?.id === gate.id ? messages.mapExit : messages.mapGate)
      .replace('{state}', label);
    const rectangle = svg('rect', {
      x: gate.x, y: gate.y, width: gate.width, height: gate.height,
      class: `map-gate ${state}`, 'data-gate-id': gate.id, 'data-state': state,
      'aria-label': description,
    });
    const title = svg('title');
    title.textContent = description;
    rectangle.append(title);
    const marker = svg('text', {
      x: gate.x + gate.width / 2, y: gate.y + gate.height / 2,
      class: 'map-gate-symbol', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
    });
    marker.textContent = state === 'open' ? '/' : state === 'unlockable' ? '+' : 'X';
    group.append(rectangle, marker);
  }
}
