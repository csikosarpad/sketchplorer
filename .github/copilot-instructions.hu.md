# Projektszabályok - Sketchplorer

[English version](./copilot-instructions.md)

## Architektúra és Skill-illeszkedés
- **Technológiai stack:** Vite, React 19, TypeScript (strict), Phaser 4, Zustand, Howler.js, Zod.
- **Nyelvi szabály:** A felhasználói kommunikáció és a magyar nyelvű dokumentáció (`*.hu.md`) magyarul történik, de **minden forráskód, típusnév, fájl- és mappanév, kód-komment és git commit üzenet kizárólag angol nyelvű lehet**.
- **Aktív skillek:** Kövesd a munkaterület skilljeit (`frontend-separation`, `css-nesting`, valamint a `nano-banana-pro-openrouter` skillt az induló/helyettesítő grafikák generálásához).
- **Phaser 4 és MCP használata:** Minden Phaser 4 renderelés, 2D világítás, szűrő, maszk, fizika vagy dinamikus textúra kódírása előtt kérdezd le a `phaser-docs` MCP szervert. Ne használj elavult Phaser 3 API-kat.
- **Szigorú szétválasztás (`frontend-separation`):** A játékciklus, a fizika, a világítás és a Phaser Scene-ek szigorúan a `src/game/` mappában, tiszta TypeScript osztályokban maradjanak. Soha ne használj React state-et vagy Zustand frissítést a képkockánkénti ciklusban (`update(time, delta)`).
- **CSS szabványok (`css-nesting`):** Használj natív CSS egymásba ágyazást (`&`) a komponensek és a HUD stíluslapjaiban (`src/game/hud.css`), külön előfeldolgozó (pl. Sass) bevezetése nélkül.
- **Delta idő:** Minden mozgáshoz, zseblámpa/fáklya energiafogyáshoz, pislákoláshoz és újratöltéshez normalizált `delta` időt használj.

## Alapvető játékmenet és világítás
- **Koncepció:** Felülnézetes (2D top-down) felfedező és szabadulószobás logikai játék, ahol a kézzel rajzolt karakterek és egyedi térképek egy sötét, ismeretlen világban kelnek életre.
- **Világítás és Fog of War:**
  - A pályák sötétben indulnak. Csak a játékos zseblámpájának/fáklyájának fényköre és a felfedezett fényforrások világítják meg a környezetet (`setLighting(true)` és egységesített Phaser 4 maszkok/szűrők).
  - **Láthatatlan tinta és nyomok:** A titkos szimbólumok, csapdák és térképdarabok csak akkor válnak láthatóvá és interaktívvá, ha rájuk esik az aktív fénykúp.
  - **Térkép:** Egyetlen megnyitható áttekintő térkép mutatja a belépéssel felfedezett szobákat és az ismeretlen szobák felé vezető átjárók jelölését; külön minitérkép nincs. A részletes szabályokat lásd a [játékmeneti döntésekben](../docs/gameplay-rules.hu.md).
- **Kézzel rajzolt eszközök (Sketch Studio):**
  - Támogasd mind a beépített alapkaraktereket/pályákat, mind a játékosok saját rajzait (böngészős rajzpad vagy befotózott papírrajz feltöltése).
  - A feltöltött rajzokat kliensoldalon dolgozd fel (fehér háttér eltávolítása, körbevágás, opcionális kivágott papír-kontúr, fáklya rögzítési pont), és tiszta, átlátszó PNG textúraként add át a Phaser textúrakezelőjének.

## HUD, állapotkezelés és képernyő
- **Nézőtér:** Fix virtuális felbontás (pl. `1280x720`), középre igazítva és képaránytartóan skálázva, hogy a látótávolság és a feladványok minden képernyőn azonosak legyenek.
- **Imperatív HUD:** A játékbeli HUD-ot (`src/game/GameHud.ts` + `src/game/hud.css`) imperatív HTML/SVG rétegként jelenítsd meg a Phaser vászonnal együtt skálázva; a React csak a menüket, a Rajzstúdiót és a Pályaszerkesztőt kezeli.
- **Állapot-híd:** A tartós előrehaladáshoz, feloldott pályákhoz és mentett egyedi rajzokhoz Zustand store-t (`src/store/`) használj `localStorage` mentéssel.

## Pályák, validáció és többnyelvűség
- **JSON pályák és Pályaszerkesztő:** A beépített (`public/levels/`) és saját pályákat validált JSON formátumban tárold, közös Zod sémákkal (`src/types/`). Hibás pálya esetén jeleníts meg lokalizált hibaüzenetet.
- **Hangok:** A hangkezelést a Phasertől függetlenül, Howler.js segítségével (`src/audio/`) oldd meg.
- **Többnyelvűség:** Támogasd a magyar (`hu-HU`), angol (`en-US`) és német (`de-DE`) nyelvet típusos szótárakkal (`src/locales/hu.ts`, `en.ts`, `de.ts`), újraindítás nélküli nyelvváltással.

## Mérnöki minőség
- **Minőségi kapu (`pnpm verify`):** Tartsd fenn az egyetlen, első hibánál megálló `pnpm verify` parancsot (szigorú TypeScript ellenőrzés, Vitest tesztek, build és Playwright füsttesztek).
- **Dokumentációs fegyelem:** Viselkedésváltozáskor írj célzott teszteket, és frissítsd párhuzamosan a magyar és angol dokumentációt is.
