## Nyelvi szabályok

- A magyar nyelvű kommunikáció és dokumentáció mellett a forráskód,
  azonosítók, fájlnevek, megjegyzések és commitüzenetek angol nyelvűek.

## Induló jelenet

- A projekt `.mcp.json` fájlja a hivatalos Phaser dokumentációs MCP-t állítja be
  `phaser-docs` néven. Az API-dokumentációból a telepített Phaser-verzióhoz
  megfelelőt használd, és ellenőrizd, hogy a szerver elérhető-e az aktív
  Copilot-munkamenetben.
- Függőségek telepítése: `pnpm install`.
- A `package.json` `packageManager` értékének módosítása után futtasd a
  `pnpm install --lockfile-only` parancsot, és commitold a frissített
  `pnpm-lock.yaml` fájlt. A CI `pnpm install --frozen-lockfile` parancsa a
  csomagkezelő metaadatainak összhangját is ellenőrzi.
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
- Az egységtesztek a jsdom böngészős `localStorage` tárolóját használják,
  nem a Node fájlalapú tárolóját; nem kell `--localstorage-file` kapcsoló.
- Az ellenőrzés előtt a Chromium telepítése szükséges a
  `pnpm exec playwright install chromium` paranccsal, majd a teljes minőségi
  kapu a `pnpm verify` paranccsal indítható. Linuxos CI-környezetben a
  `pnpm exec playwright install --with-deps chromium` a rendszerfüggőségeket
  is telepíti.
- A böngészős tesztek ellenőrzik a WebGL-megjelenítést és a hiányára adott
  hibajelzést, a mentett lámpabeállítás hatását és a vászon méretezését
  asztali és mobil nézetekben. A mozgástesztek a kirajzolt jelölőt a vászon
  natív felbontásán mérik, CSS-skálázástól függetlenül, a billentyűfelengedés
  után pedig megvárják a játék képkockáinak feldolgozását.
  A GitHub Actions ugyanezt a minőségi kaput
  futtatja push, pull request vagy kézi indítás esetén; az első távoli futtatás
  még hátravan. Sikeres `main` push után az ellenőrzött `dist/` hét napig
  letölthető `verified-frontend` artifactként. Automatikus élesítés nincs.

## Telepítés alkönyvtárba

1. A projekt mappájában futtasd a `pnpm build` parancsot.
2. A webkiszolgálón másold a `dist/` **tartalmát** a kívánt könyvtárba,
   az `index.html`, az `assets/` és a `game-config.json` megtartásával.
3. Nyisd meg a könyvtár URL-jét záró perjellel, például
   `https://example.com/sketchplorer/`. A JavaScript, a CSS és a konfiguráció
   innen, relatív útvonalon töltődik be.
4. A böngésző Network paneljén ellenőrizd, hogy mindegyik fájl sikeresen
   betöltődött. Feltétel, hogy a statikus kiszolgáló a könyvtárhoz tartozó
   `index.html`-t szolgálja ki; későbbi kliensoldali útvonalakhoz külön
   kiszolgáló- és alapútvonal-beállítás szükséges lehet.

Az `@/` alias a forráskódban az `src/` mappára mutat, és a TypeScript, a Vite
és a Vitest is ismeri. Nem ez határozza meg az éles webes alapútvonalat.

## Fejlesztési ütemterv

### Első több szobás szelet

A **Küldetés indítása** gomb a validált
[`public/levels/first-mission.json`](../public/levels/first-mission.json)
pályát tölti be. Sétálj a sárga kulcshoz, majd a narancsszínű ajtóhoz:
a megfelelő kulcs egyszer elfogy, az ajtó kinyílik, és átkerülsz a másik szobába.
A nyitott kapcsolat oda-vissza járható, a kulcs nem jelenik meg újra.
A zöld négyzetek opcionális kapcsolók: odasétálással tartós szobavilágítást
kapcsolnak. A lila négyzet kötelező ereklye, az arany négyzet opcionális kincs.
A második szobában vedd fel az ereklyét, majd érd el a cián kijáratot.
Ereklye + kijárat részleges, ezek + minden kincs teljes eredményt ad.
Ereklye nélkül a kijárat nem fejezi be a küldetést. Ezek normál tárgyak,
nem láthatatlan tintás nyomok; a kapcsoló nem előlegezi meg a fényfeladványokat.
A HUD a szobát, bejártságot, kulcsokat, ajtókat, célokat, kincseket és
világítást jelzi. A **Küldetéssúgó** megnyitásával olvasható a jelmagyarázat.
Álló nézetben a küldetésvezérlők a vászon alatt jelennek meg, így nem fogják el
a mozgási kattintásokat; a hosszabb súgótartalom görgethető.

Mindkét mozgásmód működik. A **Vissza a tesztszobába** eldobja ezt az ideiglenes
küldetést; a következő indítás friss állapotú. Az eredményképernyő alatt a játék
megáll; az **Újrajátszás** új küldetést kezd, vagy visszatérhetsz a tesztszobába.
Az eredmény szövege HU/EN/DE nyelvváltásra újraindítás nélkül frissül.
Óra, mentés/újrapróbálás, rejtett nyomok és filmszerű átmenetek még nincsenek.
A tesztszobai Újrakezdés gomb a küldetésben rejtett, nem helyettesíti a későbbi
jóváhagyott visszaállítási szabályt. Hibás/hiányzó pálya lokalizált hibát jelez.

- [Magyar fejlesztési ütemterv](./development-roadmap.hu.md)
- [English development roadmap](./development-roadmap.md)
- [Játékmeneti szabályok](./gameplay-rules.hu.md)
- [Feladvány- és látványterv](../plan/docs/gameplay-and-transitions.md)

A teljes jóváhagyott terv még nem a prototípus funkciólistája: közös küldetésóra,
teljes mentés/visszaállítás, halvány környezeti emlékezet, fénykitakarás, két
kézi fény és feladványok következnek az ütemterv szerint. A térkép `Tab`,
a némítás `M`; tekercsek ismeretlen alaprajzokat is felfedhetnek.
