import type { Messages } from './types';

export const hu: Messages = {
  webglUnavailable: 'A WebGL nem érhető el. Engedélyezd a hardveres gyorsítást, vagy próbálj ki egy WebGL-t támogató böngészőt.',
  gameConfigUnavailable: 'Nem sikerült betölteni a játék beállításait. Ellenőrizd a konfigurációs fájlt, és töltsd újra az oldalt.',
  pause: 'Szünet',
  resume: 'Folytatás',
  restart: 'Újrakezdés',
  paused: 'Szüneteltetve',
  navigationUnavailable: 'A célpont nem érhető el.',
  startMission: 'Küldetés indítása',
  testRoom: 'Vissza a tesztszobába',
  missionLoading: 'Küldetés betöltése…',
  missionUnavailable: 'Nem sikerült betölteni a küldetést. Ellenőrizd a pályafájlt, és próbáld újra.',
  missionPrototype: 'Szobabejárási prototípus — visszaszámláló és mentés még nincs.',
  missionStatus: 'Szoba {room}/{total} · Bejárt: {visited} · Kulcsok: {keys} · Nyitott ajtók: {doors}',
};
