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
  A Phaser 4 fénykúpja az egér irányát követi; nincs képkockánkénti React-frissítés.
- A `src/components/PhaserCanvas.tsx` a Phaser-játék életciklusát kezeli.
- A mentett lámpabeállítás a `src/store/gameStore.ts` állományban található.
- Az ellenőrzés előtt a Chromium telepítése szükséges a
  `pnpm exec playwright install chromium` paranccsal, majd a teljes minőségi
  kapu a `pnpm verify` paranccsal indítható. Linuxos CI-környezetben a
  `pnpm exec playwright install --with-deps chromium` a rendszerfüggőségeket
  is telepíti.
- A böngészős teszt ellenőrzi a WebGL-megjelenítést és a vászon méretezését
  asztali és mobil nézetekben. A GitHub Actions ugyanezt a minőségi kaput
  futtatja; az első távoli futtatás még hátravan.

## Fejlesztési ütemterv

- [Magyar fejlesztési ütemterv](./development-roadmap.hu.md)
- [English development roadmap](./development-roadmap.md)
