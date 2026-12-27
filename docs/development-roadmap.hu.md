# Sketchplorer fejlesztési ütemterv

## Jelenlegi alapvonal

- Futtatható Vite + React + TypeScript projekt.
- Phaser 4 vászon 1280×720 virtuális felbontással.
- Egy sötét `ExploreScene` egérrel irányítható kúpfénnyel.
- Alap Zustand perzisztencia.
- Háromnyelvű szünet, folytatás és szobai újrakezdés.
- Működő strict TypeScript, Vitest, Vite build és Playwright füstteszt.
- Van billentyűzettel és egérkattintással mozgatható játékos, szobahatár- és belső
  akadályütközés; érintéses irányítás, pályabetöltés, feladvány, HUD, hang és
  valódi rajzolt tartalom még nincs.

## Tervezett játékmenet

A játékos egy sötét vagy félhomályos helyen kezd, zseblámpával vagy fáklyával.
A pálya egymáshoz kapcsolódó szobákból és termekből áll: ezeknek egy vagy több
ajtajuk lehet. A játékos felfedezi a helyiségeket, megtalálja a kulcsokat és a
kapcsolókat, célokat teljesít, majd teljes vagy részleges eredménnyel fejezi be
a küldetést.

- **Ajtók és kulcsok:** egyes ajtók kulccsal nyithatók. Ha egy szobában zárt
  ajtó van, ugyanabban a szobában legalább egy kulcsnak kell lennie, amely
  annak a szobának valamelyik zárt ajtaját nyitja. Nem feltétel, hogy minden
  ottani ajtó kulcsa ugyanabban a szobában legyen.
- **Szobaváltás:** a megnyitott kapcsolatokon a játékos a következő szobába
  léphet, és vissza is térhet a korábbiakba. A korábban bekövetkezett
  állapotváltozások szobaváltáskor megmaradnak.
- **Szobavilágítás:** a felfedezett szobában megkereshető egy elhelyezett
  kapcsoló, amellyel fényt lehet gyújtani. A rejtett nyomok interakciójára
  továbbra is az aktív fénykúp szabálya érvényes; a szobavilágítás ezt nem
  váltja ki automatikusan.
- **Térkép:** a teljes pálya belső nyilvántartása tartalmazza a szobákat és
  kapcsolataikat, a felfedezettséget, valamint az ajtók nyitott vagy zárt
  állapotát. A nagy térkép játékosnak megjelenített információiról még dönteni
  kell. Egy lehetséges minitérkép csak felfedezett szobákat mutatna.
- **Küldetés:** a befejezés lehet teljes vagy részleges; a célok, a két
  eredmény pontos feltételei és a befejezés módja még tervezési döntést
  igényelnek.

Később egy rövid bevezető intró is készülhet; tartalma és megvalósítása még
nincs meghatározva.

## Fejlesztési alapelvek

1. Minden mérföldkövet egy rövid, játszható eredménnyel zárunk.
2. Először a fő játékhurok, utána a tartalomkészítő eszközök készülnek el.
3. A Phaser képkockánkénti logika csak a `src/game/` alatt marad.
4. Pályaadatot nem kódba, hanem validált JSON-ba helyezünk.
5. A megvilágítással kapcsolatos szabályok egy közös rendszerben éljenek,
   ne külön jelenetenként vagy objektumanként másolt logikaként.
6. Minden viselkedésváltozáshoz célzott teszt és HU/EN dokumentáció tartozik.
7. A `pnpm verify` minden mérföldkő végén kötelező minőségi kapu.

## Prioritási sorrend

### 0. mérföldkő — Stabil alapok

**Cél:** A projektváz támogatja a következő rendszereket anélkül, hogy a
felelősségi körök összekeverednének.

- [ ] A README-ban dokumentált, ténylegesen használt mappák létrehozása.
- [x] Zod és Howler.js hozzáadása a deklarált technológiai stackhez.
- [ ] Alap game-event bridge létrehozása Phaser és React/Zustand között.
  A lámpabeállítás store → jelenet szinkronizálása elkészült és tesztelt;
  a jelenet → store események még hátravannak.
- [ ] Jelenetspecifikus hibák lokalizált megjelenítése.
  A WebGL hiányát már lokalizált üzenet jelzi; a többi indulási és
  jelenetspecifikus hiba kezelése még hátravan.
- [x] Egységes Phaser WebGL használat, fix nézőtér és skálázási teszt.
- [x] CI-alap előkészítése a `pnpm verify` futtatásához (GitHubon még nem
  ellenőrizve).

**Kész, ha:** a jelenlegi jelenet változatlanul működik, a minőségi kapu
automatikusan futtatható, és az eseményhídot teszt bizonyítja.

### 1. mérföldkő — Felfedezhető első szoba

**Cél:** A jelenlegi álló lámpából valódi, irányítható top-down játék lesz.

- [x] `Explorer` játékos-entitás létrehozása.
- [ ] WASD/nyílbillentyű és érintéses mozgás.
  A billentyűzetes irányítás elkészült; az érintéses még hátravan.
- [x] Egérkattintásos mozgás a jelenlegi szobában, akadálykerüléssel.
- [x] Időlépéstől független mozgás az Arcade Physics sebességével.
- [x] Arcade Physics és szobahatár-ütközés.
  A meglévő két téglalap és a kör alakú akadály is ütközik.
- [x] Zseblámpa a játékos pozíciójához kötése.
- [ ] Fénykúp forgatása az egér vagy érintés irányába.
- [ ] Döntés a statikus vagy kamerával követett szobanézetről az első
  tesztpálya alapján.
- [x] Pause és újrakezdés a jelenlegi szobában.
  Az újrakezdés a mentett lámpabeállítást megőrzi; későbbi küldetésállapot
  elvesztésének kezelését még meg kell tervezni.

**Kész, ha:** a játékos akadályoktól függetlenül elér minden kívánt pontot,
falba nem tud áthaladni, és a lámpa végig a játékossal mozog.

### 2. mérföldkő — Első több szobás küldetés

**Cél:** Egy rövid, több szobából álló pálya oda-vissza bejárható, és
küldetésként befejezhető legyen.

- [ ] Legalább két összekapcsolt szoba falakkal, akadályokkal és ajtókkal.
- [ ] Kulcs megtalálása és hozzá tartozó zárt ajtó kinyitása a fenti szabály
  szerint.
- [ ] Átlépés az ajtón és visszatérés; az ajtó, a kulcs és a szobák állapotának
  megőrzése.
- [ ] Felfedezett szobában megtalálható kapcsoló és szobavilágítás.
- [ ] Egyszerű küldetéscélok és teljes vagy részleges befejezés a jóváhagyott
  feltételek szerint.
- [ ] Imperatív `GameHud` a releváns célok és állapotok kijelzésével.
- [ ] Eredményképernyő, újrajátszás és visszatérés a menübe.
- [ ] E2E tesztek a kulcs → ajtó → másik szoba → visszatérés útvonalra és a
  teljes, illetve részleges befejezésre.

**Kész, ha:** a két szoba között mindkét irányban lehet közlekedni, az
állapotuk visszatérés után is helyes, és a kétféle küldetéseredmény tesztelt.

### 3. mérföldkő — Validált pályaadatok

**Cél:** A játéklogika elválik az első, kézzel szerkesztett pályától.

- [ ] Közös Zod pályaséma létrehozása.
- [ ] `public/levels/` bevezetése.
- [ ] Szobák, összekötött ajtók, kulcsok, kapcsolók, falak,
  játékos-kezdőpont és küldetéscélok JSON-reprezentációja.
- [ ] A kapcsolatok és kulcs–ajtó hivatkozások, valamint a szobán belüli
  kulcsszabály validálása; a hibás vagy hiányzó hivatkozások jelzése.
- [ ] `BootScene` és aszinkron pályabetöltés.
- [ ] Hibás pálya lokalizált, explicit kezelésével.
- [ ] Sémával validált pályatesztek.
- [ ] Az első pálya áthelyezése kódból JSON-be.

**Kész, ha:** az első pálya tartalma teljes egészében JSON-ből érkezik,
érvénytelen adat nem kerül játékba néma alapértékkel vagy összeomlással.

### 4. mérföldkő — Világítás és térképek

**Cél:** A felfedezés, a szobavilágítás és a térkép állapota összhangban marad.

- [ ] A szobák, ajtók, felfedezettség és kapcsolt világítás közös
  állapotmodellje a teljes pályához.
- [ ] Nagy térkép megjelenítése a jóváhagyott felfedezési szabályok szerint.
- [ ] Opcionális, csak a felfedezett szobákat megjelenítő minitérkép tervezése.
- [ ] A fel nem fedezett és felfedezett szobák, valamint az ismert ajtók
  állapotváltozásainak tesztje.
- [ ] Titkos nyomok láthatósága és interakciója csak az aktív fénykúp alatt.
- [ ] A fog of war és a felfedezés részletességének meghatározása.
- [ ] Lámpaenergia, fogyasztás és újratöltés megvalósítása csak a szabályok
  jóváhagyása után.

**Kész, ha:** a bejárás és a visszatérés során a térkép és a szobák állapotai
konzisztensek, és a rejtett nyomok nem válnak interaktívvá a fénykúpon kívül.

### 5. mérföldkő — Reaktív felület, lokalizáció és audio

**Cél:** A játék minden alap állapota elérhető és érthető három nyelven.

- [ ] Menü, szünet, beállítások és eredményképernyő.
- [ ] Magyar, angol és német típusos szótár.
- [ ] Nyelvváltás aktív játék közben újraindítás nélkül.
- [ ] Howler-alapú zene és hangeffekt-kezelés.
- [ ] Külön zene- és effekt hangerő, mute és tab-elrejtési szünet.
- [ ] Billentyűzet-, egér- és touch-kezelések súgója.
- [ ] Alap hozzáférhetőségi beállítások és fókuszkezelés.

**Kész, ha:** minden látható szöveg, hibajelzés és HUD-kulcs lokalizált,
valamint hang és szünet tab-elrejtéskor is helyesen kezelődik.

### 6. mérföldkő — Feladványrendszer és több játékmechanika

**Cél:** Az első pálya helyett újrafelhasználható escape-room építőkockák
álljanak rendelkezésre.

- [ ] Az alap kulcs- és kapcsolómechanika bővítése tárgyakkal és
  állapotfeltételekkel.
- [ ] Több rejtett nyomot igénylő térképdarab.
- [ ] Környezetvezérelt ajtó vagy zár.
- [ ] Csapdafigyelmeztetések világítási feltétellel.
- [ ] Egymástól függetlenül tesztelhető feladványlogika.
- [ ] Legalább három rövid, eltérő mechanikájú beépített pálya.
- [ ] Automatikus pályavalidáció a hozzáférhetetlen cél vagy hiányzó kapcsolat
  felismeréséhez, amennyiben ez a sémából bizonyítható.

**Kész, ha:** ugyanahhoz a mechanikához több pálya rendelhető, és a jelenet
nem tartalmaz pályaazonosítóra épülő egyedi elágazásokat.

### 7. mérföldkő — Sketch Studio

**Cél:** A játékos saját rajza biztonságosan, kliensoldalon váljon játékos
sprite-tá.

- [ ] Rajzvászon létrehozása.
- [ ] Papírfotó feltöltése és előnézet.
- [ ] Háttérelsötétítés, vágás és fehér háttér eltávolítása.
- [ ] Opcionális körvonal/papírkontúr.
- [ ] Lámpa rögzítési pont kijelölése.
- [ ] Átlátszó PNG export és Phaser dynamic texture integráció.
- [ ] A rajz méretének, formátumának és memóriájának korlátozása.
- [ ] Mentés, kiválasztás és törlés a Zustand + `localStorage` hídon.
- [ ] Játékosrajz használata és beépített karakterre visszaállítás.

**Kész, ha:** egy böngészőben rajzolt vagy feltöltött karakter ugyanannak a
beépített karakternek minden ütközési, világítási és mozgási tulajdonságát
megkapja, a kép pixelei pedig nem módosítják a játékmeneti szabályokat.

### 8. mérföldkő — Pályaszerkesztő

**Cél:** A JSON pályasémát felhasználóbarát szerkesztő készítsen és olvasson.

- [ ] Szobák és kapcsolataik szerkesztése ajtókkal, kulcsokkal, kapcsolókkal,
  nyomokkal, küldetéscélokkal és játékos-kezdőponttal.
- [ ] Objektumok kiválasztása és tulajdonságaik szerkesztése.
- [ ] Ugyanazon Zod séma használata runtime-ban és szerkesztőben.
- [ ] Import/export.
- [ ] Hibajelzések lokalizált, objektumhoz kötött megjelenítése.
- [ ] Azonnali próbaindítás.
- [ ] Változatok mentése `localStorage`-ba.
- [ ] E2E teszt szerkesztés → export → import → játék folyamatra.

**Kész, ha:** egy szerkesztőben készített pálya exportálható, újraimportálható és
játszható, adatok vesztése vagy szerkesztői saját sémák bevezetése nélkül.

### 9. mérföldkő — Tartalom, polírozás és kiadási előkészítés

**Cél:** A technikai vertikális szelet koherens, átadható játékká váljon.

- [ ] Legalább egy kész, egybefüggő kezdő kampány.
- [ ] Beépített karakterek és licencdokumentáció.
- [ ] Kifejezett asset-előkészítési folyamat.
- [ ] Teljesítményteszt valódi mobil- és desktop böngészőben.
- [ ] Betöltési és hibakezelési állapotok.
- [ ] Mentésverzió és inkompatibilis mentések kezelése.
- [ ] Lokalizációs kulcsok hiányának tesztje.
- [ ] Kiadás előtti `pnpm verify`.
- [ ] Telepítési és GitHub Pages/Vercel/egyéb hosting döntés.

**Kész, ha:** friss környezetből egy parancsban telepíthető, validálható,
buildelhető és telepíthető; a fő játékút végponttól végpontig tesztelt.

## Javasolt első fejlesztési sprintek

### Sprint A — Játszható jelenet

- [ ] 1. mérföldkő: Explorer, mozgás, ütközés.
- [x] Fénykúp leválasztása külön `FlashlightSystem` osztályba.
- [ ] Pause/újraindítás.
- [ ] Mozgási és ütközési egységtesztek.

### Sprint B — Végigjátszható ciklus

- [ ] Két összekötött szoba, kulcsos ajtó és kétirányú szobaváltás.
- [ ] Szobakapcsoló, világítás és a szobaállapotok megőrzése.
- [ ] Küldetéscélok, teljes és részleges eredmény jóváhagyott szabályokkal.
- [ ] Egyszerű imperatív HUD.
- [ ] Eredményképernyő és E2E tesztek a bejárásra és a befejezésekre.

### Sprint C — Adatvezérelt pálya

- [ ] Zod séma.
- [ ] Az első több szobás pálya JSON-be költöztetése és a kulcsszabály
  validálása.
- [ ] `BootScene` és validációs hibák.
- [ ] Pályabetöltési, kapcsolati és kulcs–ajtó tesztek.

## Döntést igénylő játéktervezési pontok

Ezeket nem érdemes a terv előtt néma alapértékként eldönteni:

1. Mitől számít egy szoba felfedezettnek: belépéstől, megvilágítástól vagy
   más feltételtől?
2. Mit mutasson a nagy térkép a még fel nem fedezett szobákból és azok
   ajtóállapotából? Szükséges-e külön minitérkép?
3. Milyen célok és befejezési feltételek különböztetik meg a teljes és a
   részleges küldetéseredményt?
4. A kulcs fogyjon-e használatkor, használható-e több ajtóhoz, és az ajtók
   visszazárhatók-e?
5. A kapcsoló minden szobában kötelező-e, kikapcsolható-e, és a világítás
   meddig marad bekapcsolva?
6. Statikus vagy kamerával követett szobanézet legyen?
7. Fogyjon-e a lámpa energiája, és ha igen, hogyan tölthető újra?
8. A nyom begyűjtésre vagy megvilágításra aktiválódjon?
9. Az egyéni pályák először csak helyiek legyenek, vagy import/export is kell?
10. Mekkora ütközési alakzatot kapjon a saját rajz?

## Következő konkrét lépés

A legfontosabb következő implementáció a **Sprint A első fele**:

1. `Explorer` entitás.
2. Falakkal és későbbi ajtókapcsolatoknak helyet adó egyszerű szoba.
3. WASD/nyílbillentyűs mozgás.
4. A fénykúp játékoshoz kapcsolása.
5. Ütközési és mozgási tesztek.

Ez a lehető legkisebb olyan lépés, amelyből a sárga pontból valóban
felfedezőjáték lesz, miközben még nem kell pályaszerkesztőt vagy képfeldolgozást
bevezetni.
