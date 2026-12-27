import type { Messages } from './types';

export const en: Messages = {
  webglUnavailable: 'WebGL is unavailable. Enable hardware acceleration or try a browser that supports WebGL.',
  gameConfigUnavailable: 'Unable to load the game configuration. Check the configuration file and reload the page.',
  pause: 'Pause',
  resume: 'Resume',
  restart: 'Restart',
  paused: 'Paused',
  navigationUnavailable: 'Unable to reach that destination.',
  startMission: 'Start mission',
  testRoom: 'Back to test room',
  missionLoading: 'Loading mission…',
  missionUnavailable: 'Unable to load the mission. Check the level file and try again.',
  missionPrototype: 'Room traversal prototype — countdown and saving are not available yet.',
  missionStatus: 'Room {room}/{total} · Visited: {visited} · Keys: {keys} · Open doors: {doors}',
};
