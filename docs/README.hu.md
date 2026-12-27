## Nyelvi szabályok

- A magyar nyelvű kommunikáció és dokumentáció mellett a forráskód,
  azonosítók, fájlnevek, megjegyzések és commitüzenetek angol nyelvűek.

## Induló jelenet

- A projekt `.mcp.json` fájlja a hivatalos Phaser dokumentációs MCP-t állítja be
  `phaser-docs` néven. Az API-dokumentációból a telepített Phaser-verzióhoz
  megfelelőt használd, és ellenőrizd, hogy a szerver elérhető-e az aktív
  Copilot-munkamenetben.
- Függőségek telepítése: `pnpm install`.
- Fejlesztői szerver indítása: `pnpm dev`.
- Az 1280×720-as kezdő szobát a `src/game/scenes/ExploreScene.ts` tartalmazza.
  A tesztszoba labirintusszerű, a játékos ütközési sugara 9 px, sebessége
  140 px/s, a fénykúp hatótávja 240 px.
  A játékos WASD-vel, a nyilakkal, bal egérkattintással vagy koppintással
  mozog, a fénykúp az egér vagy érintés irányát követi. A kiválasztott cél
  felé alapértelmezésben egyenesen halad, és az első falnál, akadálynál vagy
  szobahatárnál megáll. A [`public/game-config.json`](../public/game-config.json)
  fájl `pointerMovement` értéke `pathfinding` esetén bekapcsolja az automatikus
  akadálykerülést, `stop-at-obstacle` esetén közvetlen mozgást választ.
  Módosítás után töltsd újra az oldalt. A telepített webhely gyökerében lévő
  fájl újrafordítás nélkül szerkeszthető; hiányzó vagy hibás konfiguráció esetén
  a játék hibaüzenettel leáll. A mozgásbillentyű törli a célt, a szünet megőrzi azt.
  Az Arcade Physics a szoba határain belül tartja a játékost, és megakadályozza
  az áthaladást a belső akadályokon. Nincs
  képkockánkénti React-frissítés.
- A játék felületén szüneteltethető és folytatható a jelenet, illetve
  újrakezdhető a szoba. Az újrakezdés visszahelyezi a játékost, de a mentett
  lámpabeállítást nem módosítja. A gombok a böngésző támogatott nyelvét
  használják.
- A `src/components/PhaserCanvas.tsx` a Phaser-játék életciklusát kezeli.
- A mentett lámpabeállítás a `src/store/gameStore.ts` állományban található.
- A típusos játékhíd a lámpabeállítást továbbítja a jelenetnek közvetlen
  store-függőség nélkül. A játékból a store felé irányuló események még tervben
  vannak.
- Ha a WebGL nem érhető el, a játék a böngésző nyelvi beállítása alapján
  magyar, német vagy angol hibát jelenít meg. A többi indulási és jelenethiba
  kezelése, valamint a játékon belüli nyelvválasztó még hátravan.
- Az ellenőrzés előtt a Chromium telepítése szükséges a
  `pnpm exec playwright install chromium` paranccsal, majd a teljes minőségi
  kapu a `pnpm verify` paranccsal indítható. Linuxos CI-környezetben a
  `pnpm exec playwright install --with-deps chromium` a rendszerfüggőségeket
  is telepíti.
- A böngészős tesztek ellenőrzik a WebGL-megjelenítést és a hiányára adott
  hibajelzést, a mentett lámpabeállítás hatását és a vászon méretezését
  asztali és mobil nézetekben. A GitHub Actions ugyanezt a minőségi kaput
  futtatja; az első távoli futtatás még hátravan.

## Fejlesztési ütemterv

- [Magyar fejlesztési ütemterv](./development-roadmap.hu.md)
- [English development roadmap](./development-roadmap.md)
- [Játékmeneti szabályok](./gameplay-rules.hu.md)
