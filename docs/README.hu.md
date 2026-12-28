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
  asztali és mobil nézetekben. A mozgástesztek a kirajzolt játékost a vászon
  natív felbontásán mérik, az aszimmetrikus rajzot figyelembe véve,
  CSS-skálázástól függetlenül, a billentyűfelengedés
  után pedig megvárják a játék képkockáinak feldolgozását.
  A WebGL smoke teszt megvárja a jelenet HUD-ját, majd rendereléshez igazított
  animációs képkockában, natív vászonpixelekből mér, nem aszinkron PNG-mentésekből.
  Továbbra is tíznél több mintavételezett színt és futásidejű hibák nélküli
  működést követel meg.
  A GitHub Actions ugyanezt a minőségi kaput
  futtatja push, pull request vagy kézi indítás esetén.
  Sikeres `main` push után az ellenőrzött `dist/` hét napig
  letölthető `verified-frontend` artifactként. Automatikus élesítés nincs.

## Telepítés alkönyvtárba

1. A projekt mappájában futtasd a `pnpm build` parancsot.
2. A webkiszolgálón másold a `dist/` **tartalmát** a kívánt könyvtárba,
   az `index.html`, az `assets/`, a teljes `levels/` könyvtár és a
   `game-config.json` megtartásával.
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

### Validált pályabetöltés

A kezdő tesztlabirintus adatai a
[`public/levels/test-room.json`](../public/levels/test-room.json) fájlban vannak:
a kezdőpont, falak és körakadály változatlanok. A közös
[`loadValidatedJson`](../src/game/loadValidatedJson.ts) megszakítható,
`cache: 'no-store'` kérésből validál, még a Phaser-játék létrehozása előtt.
A BootScene ezután a képeket tölti, és csak siker esetén indítja az ExploreScene-t.
Hibás/hiányzó adatnál lokalizált hiba látható, nincs beégetett helyettesítő pálya.
A tesztszoba sémája a geometriai határokat és az akadálymentes kezdőpontot is
ellenőrzi. A közös [geometriai](../src/types/roomGeometry.ts) és
[küldetéssémákat](../src/types/mission.ts) később a szerkesztő is használhatja.
A virtuális nézet és a rajzolási stílus továbbra is kódban marad.
A telepített JSON módosítása után töltsd újra az oldalt.
A küldetés játékadatai változatlanok; az új térképi metadata mentésmigrációját
az alábbi 4/A szakasz írja le.

### Első több szobás szelet

A **Küldetés indítása** gomb a validált
[`public/levels/first-mission.json`](../public/levels/first-mission.json)
pályát tölti be. Sétálj a rajzolt kulcshoz, majd a kapuhoz:
a megfelelő kulcs egyszer elfogy, az ajtó kinyílik, és átkerülsz a másik szobába.
A nyitott kapcsolat oda-vissza járható, a kulcs nem jelenik meg újra.
Minden kulcs csak a saját szobájának ajtajára vagy kijáratára hivatkozik;
másik szobában talált kapukulcsot nem támogatunk.
A karos kapcsolók odasétálással tartós szobavilágítást kapcsolnak.
A tekercs kötelező ereklye, a fiola opcionális kincs; utóbbihoz ládakép is
választható. A második szoba kulcsa a kijárati kaput nyitja, odasétáláskor
egyszer elhasználódva. Sem a tekercs, sem a szobavilágítás nem nyitja a kaput;
a befejezéshez a tekercs és a nyitott kijárat is kell.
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
Rejtett nyomok, csapdák és filmszerű átmenetek még nincsenek.
A tesztszobai Újrakezdés gomb a küldetésben rejtett.
Hibás/hiányzó pálya lokalizált hibát jelez.

### Küldetésóra és mentés

Az imperatív HUD a
[`room-map-torch-game-03.jpg`](../plan/graphics/room-map-torch-game-03.jpg)
rajzos elrendezését követi: bal felül szoba, SVG kulcs-/ereklye-/kincsszámlálók,
csak jelző lámpaikon és küldetésóra; jobb felül mentés és szünet.
Alul rövid mozgási súgó és állapotjelzés látható. A nagy, fedő panelek helyett
vékony, visszafogott keretek vannak; mobilon tördelődnek, nem fogják el a mozgást.
A bejárt szobák, nyitott ajtók és szobavilágítás teljes összegzése képernyőolvasóval
elérhető. Nincs fáklyaváltó, üzemanyagsáv vagy még nem működő
gyorsbillentyű. A részletes utasítások a **Küldetéssúgó** alatt találhatók.

A validált küldetés `startingTimeMs: 60000` kezdőidővel indul. Az első
szobában `(500, 500)` helyen egy kék fiola `bonusMs: 15000` időt ad.
Minden szoba megadja a `timeBonuses` tömbjét, az üreseket is. Egy bónusz
szobaváltás és visszatérés után sem vehető fel újra az adott küldetésállapotban.
Az óra kikapcsolt lámpával is fogy; szünetben és háttérlapon a teljes
szimulációval együtt áll. Legfeljebb 15 másodpercnél piros, finoman pulzáló
HUD és visszafogott lámpapislákolás figyelmeztet. A csökkentett mozgás
beállítása mindkét hatást kikapcsolja, az órát nem.

A **Küldetés mentése** játékban, szünetben és térképnézés közben használható.
Újratöltés után a tesztszobai **Mentett küldetés folytatása** tölti vissza.
Időlejáratkor az **Újrapróbálás** a kézi mentést, hiányában az aktuális
szobába belépés memóriában tartott pillanatképét használja; az első szobában
is készül ilyen. Mindkét visszaállítás **szüneteltetve** indul, az órát
a **Folytatás** indítja. Az új küldetés/újrajátszás friss, a mentést nem törli.

Küldetésenként egy verziózott mentés kerül a böngésző `localStorage`
tárhelyébe, a `sketchplorer-mission:<küldetésazonosító>` kulcsra.
A pillanatkép minden megvalósított szoba bejártságát/világítását, a kulcsokat,
leltárt, nyitott kapukat, tárgyakat, felvett bónuszokat, játékospozíciót,
hátralévő/eltelt időt és lámpaállapotot/irányt/pislákolási fázist visszaállít.
A térkép ugyanebből a bejártságból, kapu- és világításállapotból épül fel;
nyitottsága átmeneti UI-állapot, nem mentendő.
Tekercses felfedezettséget, emlékezet-, csapda- és feladványállapotot még nem
szimulálunk üres mezőkkel. A mentés a teljes validált pályaadathoz kötött: játékmeneti pályamódosítás után
inkompatibilis. Hiányzó, hibás, inkompatibilis vagy nem menthető adatnál
lokalizált jelzés jelenik meg; hibás betöltés nem válik észrevétlenül hiányzó
mentéssé, a sikertelen írás nem cseréli le a korábbi mentést.

Kulcsfelvétel után a még zárt kapu visszafogott zöld keretet és HUD-jelzést
kap. A nyitott kép, ütközés megszűnése és kulcselhasználás továbbra is együtt,
odasétáláskor történik; a tekercs nem nyitja a kijáratot.

### Küldetéstérkép — 4/A mérföldkő

A küldetés HUD-jának **Térkép (Tab)** gombja vagy a vászon billentyűzetfókuszánál
a `Tab` nyitja a csak olvasható SVG-áttekintést. A meglátogatott szobák
alaprajza, falai, kapui és kijárata látható; az aktuális szoba kiemelt,
a szobavilágítás megmarad. Az ismeretlen szomszéd felé `?` jelzi az átjárót,
alaprajz és tárgyak felfedése nélkül. `X`, `+` és `/` különbözteti meg a zárt,
feloldható és nyitott kaput; kulcsfelvétel még nem jelöl valódi nyitást.

Térképnézés alatt a mozgás, az óra és a lámpaszimuláció áll.
A **Térkép bezárása (Esc)** vagy `Esc` zárja; a térképen a `Tab`/`Shift+Tab`
a mentés és bezárás között léptet. Bezáráskor visszaáll a fókusz, és a korábbi
kézi vagy háttérlap miatti szünet nem szűnik meg. A térképi mentésnek külön
lokalizált siker-/hibajelzése van. Folytatás/újrapróbálás továbbra is szüneteltetve
indul; az áttekintés a visszaállított állapotot mutatja.

Minden küldetésszobához kötelező egyedi, egész `mapPosition` (`x`/`y`, -100..100)
a [pálya-JSON-ben](../public/levels/first-mission.json): belépő `(0, 0)`, csarnok
`(1, 0)`. Ez csak térképi elhelyezés; a 60 mp, +15 mp és játékbeli geometria
változatlan. Telepítéskor a pályafájlban is frissíteni kell ezeket a mezőket;
hiányos/hibás adatnál nincs kikövetkeztetett helyettesítő elrendezés.

A térkép előtti v1 mentés csak akkor migrálható, ha a tárolt pályaazonosság
pontosan megegyezik a jelenlegi definíció `mapPosition` nélküli alakjával.
A teljes mentésvalidálás így is lefut. A migráció memóriában történik;
csak a kifejezett mentés írja az új azonosságot, sikertelen írás nem cseréli le
a régit. A pillanatkép v1 marad, mert ebben a szeletben nincs új tartós állapotmező.
A tekercses ismeretlen alaprajz, kitakarás, környezeti emlékezet és fáklya
továbbra is a 4. mérföldkő későbbi része.

### Rajzolt elemek és színezés

A játékos és a küldetéstárgyak az átlátszó
[`starter-art.png`](../src/assets/sprites/starter-art.png) atlaszból jelennek meg.
Forrásuk a `plan/graphics/dungeon-tileset-02.jpg`, `light-switch.jpg` és
`explorer-starter.jpg`. A kapcsoló fal nélkül, külön ki/be képpel készült,
a statikus játékosrajzról pedig kimaradt a festett fénysugár. A kapuk külön
nyitott/zárt képet, a belső és határoló falak ismétlődő kőfalrajzot kaptak.
A padló még prototípusgrafika. Ez a normál tekercs még nem fed fel térképet.

A kulcs, kapcsoló és tárgy opcionális `appearance` pályaadattal rendelkezik:

```json
"appearance": { "sprite": "chest", "tint": "#aaddff", "litTint": "#ffffff" }
```

A választható képek: `key`, `scroll`, `potion`, `chest`, `light-switch`, `explorer`,
`gate`, `wall`.
A `tint` az eredeti színek szorzója; a `litTint` bekapcsolt szobavilágításnál
felülírja ezt. Hiányukban a tárgy az eredeti színeit használja. A tárgyak
színére/fényességére a zseblámpa és a szobavilágítás is hat.
A küldetés opcionális `explorerAppearance` mezője a játékost állítja be;
ő kikapcsolt lámpával is látható marad. A képcsere nem módosítja az ütközési
sugarat, felvételi távolságot, mozgást, tárgyazonosítót vagy teljesítési szabályt.
A jelenlegi küldetésben továbbra is pontosan egy opcionális kincs van.
A szoba `wallAppearance` mezője a belső és határoló falakat állítja be;
egy fal saját `appearance` mezője ezt felülírja. Ajtó és kijárat is kaphat
`appearance` beállítást. A kapuk képe a tényleges nyitott állapotot követi,
a szobavilágítástól függetlenül. A kijárat saját, egyedi `id`-vel és `locked`
mezővel rendelkezik; a kulcs `doorId` mezője a saját szoba kijáratára is mutathat.

Az atlasz újragenerálása: `python scripts/prepare_starter_art.py`.
Függősége: `python -m pip install -r scripts/requirements.txt`.
Célzott ellenőrzés: `python -m unittest discover -s scripts`.
Az eredeti JPG-ket meg kell őrizni. Az atlasz módosításához új frontend build
kell; a publikus pálya JSON-jában a képkiválasztás és színezés új build nélkül
módosítható.

- [Magyar fejlesztési ütemterv](./development-roadmap.hu.md)
- [English development roadmap](./development-roadmap.md)
- [Játékmeneti szabályok](./gameplay-rules.hu.md)
- [Feladvány- és látványterv](../plan/docs/gameplay-and-transitions.md)

A teljes jóváhagyott terv még nem a prototípus funkciólistája: halvány környezeti
emlékezet, fénykitakarás, két
kézi fény és feladványok következnek az ütemterv szerint. A térkép `Tab`,
a némítás `M`; tekercsek ismeretlen alaprajzokat is felfedhetnek.
