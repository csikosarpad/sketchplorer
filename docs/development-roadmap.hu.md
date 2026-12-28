# Sketchplorer fejlesztési ütemterv

## Jelenlegi alapvonal

- Futtatható Vite + React + TypeScript projekt.
- Phaser 4 vászon 1280×720 virtuális felbontással.
- Egy sötét `ExploreScene` egérrel irányítható kúpfénnyel.
- Alap Zustand perzisztencia.
- Háromnyelvű szünet, folytatás és szobai újrakezdés.
- Rajzos, imperatív SVG HUD: bal felül szoba/leltár/lámpa/idő, jobb felül
  térkép/mentés/szünet, alul mozgási súgó. A lámpa csak jelző; nincs fáklyavezérlő.
- Működő strict TypeScript, Vitest, Vite build és Playwright füstteszt.
- Van billentyűzettel, egérkattintással és koppintással mozgatható játékos,
  szobahatár- és belső akadályütközés, valamint alap szünet-HUD; feladvány,
  hang még nincs; a padló prototípusgrafika.
- Átlátszó starter atlasz a statikus elemlámpás játékoshoz, kulcshoz,
  tekercshez, fiola/láda kincshez és fal nélküli ki/be kapcsolókhoz.
  Validált tárgyankénti képkiválasztás és alap/bekapcsolt színezés, a
  játékszabályoktól függetlenül; a fény a tárgyak színére/fényességére is hat.
- Rajzolt nyitott/zárt kapuk és ismétlődő kőfalak. A második szoba kulcsa
  a kijáratot nyitja; a tekercs ettől különálló teljesítési feltétel.
- Külön indítható, validált JSON-ből betöltött két szobás bejárási prototípus:
  kulcsfelvétel, egyszeri kulcselhasználás, közös nyitott ajtóállapot és visszatérés.
  A tesztlabirintus megmaradt; ez még nem teljes küldetés.
- Tartós szobavilágítási kapcsolók, kötelező ereklye és opcionális kincs,
  főcélhoz kötött kijárat, részleges/teljes eredmény és friss újrajátszás.
  Közös 60 mp-es óra, egy +15 mp-es bónusz, lejárati kudarc, teljes jelenlegi
  pillanatkép, kézi mentés/folytatás és szobabelépési újrapróbálás elkészült.
  A visszaállítás szüneteltetve indul; csökkentett mozgásnál nincs kritikus pulzus.
- A tesztszoba vékony válaszfalakból álló labirintus; a játékos ütközési
  sugara 9 px, sebessége 140 px/s, a fénykúp hatótávja 240 px.
- 4/A térkép meglátogatott alaprajzokkal, ismeretlen szomszédok jelölésével,
  kapu/világítás állapottal, mentéssel és szimulációs szünettel.
- Még nem implementált: tekercses térképfelfedés, csapdák, animált átmenetek, környezeti emlékezet,
  kitakarás, fáklya és feladványok.

## Tervezett játékmenet

A játékos egy sötét vagy félhomályos helyen kezd, zseblámpával vagy fáklyával.
A pálya egymáshoz kapcsolódó szobákból és termekből áll: ezeknek egy vagy több
ajtajuk lehet. A játékos felfedezi a helyiségeket, megtalálja a kulcsokat és a
kapcsolókat, célokat teljesít, majd teljes vagy részleges eredménnyel fejezi be
a küldetést.

- **Ajtók és kulcsok:** egyes ajtók kulccsal nyithatók. Ha egy szobában zárt
  ajtó van, ugyanabban a szobában legalább egy kulcsnak kell lennie, amely
  annak a szobának valamelyik zárt ajtaját nyitja. Minden kulcs a saját
  szobájának ajtajára vagy kijáratára hivatkozik; a másik szobás kulcsötlet
  egyelőre elhalasztott.
- **Szobaváltás:** a megnyitott kapcsolatokon a játékos a következő szobába
  léphet, és vissza is térhet a korábbiakba. A korábban bekövetkezett
  állapotváltozások szobaváltáskor megmaradnak.
- **Szobavilágítás:** a felfedezett szobában megkereshető egy elhelyezett
  opcionális kapcsoló, amellyel tartósan fényt lehet gyújtani. A rejtett nyomok interakciójára
  továbbra is az aktív kézi fény szabálya érvényes; a szobavilágítás ezt nem
  váltja ki automatikusan.
- **Térkép:** a teljes pálya belső nyilvántartása tartalmazza a szobákat és
  kapcsolataikat, a felfedezettséget, valamint az ajtók nyitott vagy zárt
  állapotát.   A `Tab` billentyűvel megnyitható áttekintő térkép a belépéssel felfedezett
  szobákat és az ismeretlen átjárókat mutatja. Tekercsek további ismeretlen
  alaprajzokat/titkos kapcsolatokat fedhetnek fel, külön ismert, de nem
  meglátogatott jelöléssel. Külön minitérkép nincs; `M` a némítás.
- **Küldetés:** a főcél teljesítése és a kijárat elérése részleges eredményt
  ad; az összes opcionális kincs, nyom és térképdarab begyűjtése teljes
  eredményt tesz lehetővé.
- **Idő és mentés:** az alapjátékban közös küldetésóra fogy, kikapcsolt
  lámpánál is. Kezdőidő és egyszeri bónuszok pályaadatok. Teljes, tartós kézi
  mentés készíthető; újrapróbálás ennek hiányában a szobabelépési teljes
  küldetés-pillanatképre áll vissza.
- **Fény:** a korábban bevilágított környezet halványan megmarad, a titkok nem.
  Minden tömör ütköző akadály kitakarja a fényt; mindkét kézi fény felfedhet
  nyomokat. A 2 s utófény kizárólag vizuális.

A részletes, jóváhagyott szabályokat a [játékmeneti döntések](./gameplay-rules.hu.md)
rögzítik.

A [feladvány- és látványterv](../plan/docs/gameplay-and-transitions.md) a 6–8 s-os,
variálható intrót és a küldetésátmeneteket is részletezi. Az intro csak az első
játékindításkor automatikus, átugorható és menüből újranézhető; megvalósítása
a polírozási szakaszban következik, nem a több szobás alapciklus előtt.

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
  A WebGL hiányát és a hibás/hiányzó starter képeket lokalizált üzenet jelzi; a többi indulási és
  jelenetspecifikus hiba kezelése még hátravan.
- [x] Egységes Phaser WebGL használat, fix nézőtér és skálázási teszt.
- [x] CI-alap előkészítése a `pnpm verify` futtatásához (GitHubon még nem
  ellenőrizve).

**Kész, ha:** a jelenlegi jelenet változatlanul működik, a minőségi kapu
automatikusan futtatható, és az eseményhídot teszt bizonyítja.

### 1. mérföldkő — Felfedezhető első szoba

**Cél:** A jelenlegi álló lámpából valódi, irányítható top-down játék lesz.

- [x] `Explorer` játékos-entitás létrehozása.
- [x] WASD/nyílbillentyű és koppintásos mozgás.
- [x] Konfigurálható egérkattintásos mozgás: közvetlen megállás az első
  akadálynál vagy automatikus akadálykerülés; a módváltáshoz oldalfrissítés kell.
- [x] Időlépéstől független mozgás az Arcade Physics sebességével.
- [x] Arcade Physics és szobahatár-ütközés.
  A belső válaszfalak és a kör alakú akadály is ütközik.
- [x] Zseblámpa a játékos pozíciójához kötése.
- [x] Fénykúp forgatása az egér vagy érintés irányába.
- [x] Döntés a szobanézetről: statikus, teljes szobát mutató nézet.
- [x] Pause és újrakezdés a jelenlegi szobában.
  Az újrakezdés a mentett lámpabeállítást megőrzi; későbbi küldetésállapot
  visszaállításának jóváhagyott szabálya a 2. mérföldkőben valósul meg.

**Kész, ha:** a játékos a kiválasztott módnak megfelelően az első akadálynál
megáll vagy kikerüli azt, falon nem tud áthaladni, és a lámpa követi.

### 2. mérföldkő — Első több szobás küldetés

**Cél:** Egy rövid, több szobából álló pálya oda-vissza bejárható, és
küldetésként befejezhető legyen.

- [x] Legalább két összekapcsolt szoba falakkal, akadályokkal és ajtókkal.
- [x] Kulcs megtalálása és hozzá tartozó zárt ajtó kinyitása a fenti szabály
  szerint.
- [x] Átlépés az ajtón és visszatérés; az ajtó, a kulcs és a szobák állapotának
  megőrzése.
- [x] Felfedezett szobában megtalálható kapcsoló és szobavilágítás.
- [x] Egyszerű küldetéscélok és teljes vagy részleges befejezés a jóváhagyott
  feltételek szerint.
- [x] Imperatív `GameHud` a releváns célok és állapotok kijelzésével.
  Szoba/leltár/ajtó/bejártság/cél/kincs/világítás és óra is szerepel.
- [x] Eredményképernyő, újrajátszás és visszatérés a menübe.
  A jelenlegi menücél a tesztlabirintus; teljes főmenü az 5. mérföldkőben készül.
- [x] Közös küldetésóra és egyszer felvehető időbónuszok; lejárati kudarc.
- [ ] Teljes szimuláció szüneteltetése szünetmenüben, háttérlapon, térképen
  és átmenetek alatt.
  Szünet, háttérlap és térkép kész; animált átmenetek még nincsenek.
- [x] Verziózott, validált teljes küldetés-pillanatkép, szobabelépési visszaállási pont és egy
  tartós kézi mentés küldetésenként, menüből folytatással.
- [x] Mentés játékban/szünetben; tiltás eredmény alatt;
  hibák explicit lokalizált jelzése, korábbi érvényes mentés védelme.
  Térkép/átmenet szabályai e funkciók megvalósításakor kapcsolódnak be.
- [x] Újrapróbálás a kézi mentésre, hiányában az aktuális szobabelépési
  pillanatképre; óra, leltár és minden szoba együtt áll vissza.
- [ ] Egyszerű semleges szobaváltás; a filmszerű sikerjelenet későbbi feladat.
- [x] E2E tesztek a kulcs → ajtó → másik szoba → visszatérés útvonalra és a
  teljes, illetve részleges befejezésre.
- [x] Célzott óra-, bónusz-, mentés- és visszaállítási tesztek, különösen
  elfogyasztott kulcs/nyitott ajtó konzisztenciára és böngésző utáni folytatásra.

**Kész, ha:** a két szoba között mindkét irányban lehet közlekedni, az
állapotuk visszatérés után is helyes, a kétféle küldetéseredmény, a közös
időlimit és a teljes mentés/visszaállítás tesztelt.

### 3. mérföldkő — Validált pályaadatok

**Cél:** A játéklogika elválik az első, kézzel szerkesztett pályától.

- [x] Közös Zod pályasémák a jelenlegi mechanikákhoz: szobageometria,
  tesztlabirintus és több szobás küldetés. A későbbi fény-, térkép- és
  feladványmechanikák saját mérföldkövükben bővítik a sémát, nem üres mezőkkel.
- [x] `public/levels/` bevezetése.
- [x] Szobák, összekötött ajtók, kulcsok, kapcsolók, falak,
  játékos-kezdőpont és küldetéscélok JSON-reprezentációja.
- [x] Pozitív küldetésidő, pozitív időbónuszok és egyedi objektumhivatkozások.
- [x] A 2. mérföldkő verziózott, validált mentéssémájának hozzáigazítása a
  JSON-pályához, pályaazonosság és inkompatibilis mentések explicit kezelése.
- [x] A kapcsolatok és kulcs–ajtó hivatkozások, valamint a szobán belüli
  kulcsszabály validálása; a hibás vagy hiányzó hivatkozások jelzése.
- [x] `BootScene` és aszinkron pályabetöltés.
  A közös betöltő a React-életciklus megszakítható, nem gyorsítótárazott
  kérését validálja a játék létrehozása előtt. A BootScene a képeket tölti,
  és csak sikeres betöltés után indítja az ExploreScene-t.
- [x] Hibás pálya lokalizált, explicit kezelésével.
- [x] Sémával validált pályatesztek, betöltési hibák/megszakítás, JSON-ből
  módosított kezdőpont/fal/körakadály és alkönyvtáras telepítés ellenőrzése.
- [x] Az első küldetés és az eredeti tesztlabirintus adatai JSON-ben;
  a tesztpálya kezdőpontja és akadályai változatlanok.

**Kész, ha:** az első pálya tartalma teljes egészében JSON-ből érkezik,
érvénytelen adat nem kerül játékba néma alapértékkel vagy összeomlással.

### 4. mérföldkő — Világítás és térképek

**Cél:** A felfedezés, a szobavilágítás és a térkép állapota összhangban marad.

- [x] A szobák, ajtók, felfedezettség és kapcsolt világítás közös
  állapotmodellje a teljes pályához.
- [x] 4/A: nagy SVG-térkép a meglátogatott szobák alaprajzával, aktuális szoba,
  kapu- és világításállapot. `Tab`/mobilgomb nyitja, `Esc` bezárja; mentés,
  fókuszkezelés és a korábbi szünet megőrzése. Tekercses felfedés külön, lent.
- [x] Az ismeretlen szomszédos szobák felé vezető átjárók jelölése.
- [x] A fel nem fedezett és felfedezett szobák, valamint az ismert ajtók
  állapotváltozásainak tesztje.
- [ ] Közös kitakarás a renderelésben és logikában: falak, zárt ajtók és
  minden tömör ütköző akadály.
- [ ] Halvány környezeti emlékezet, a titkok és térképfelfedezettség
  elkülönítésével; mentés/visszaállítás és szobaváltás tesztje.
- [ ] Két kézi fény: 240 px-es zseblámpakúp és 140 px-es körfáklya;
  aura/szobavilágítás nem fed fel nyomokat.
- [ ] Titkos nyomok aktív kézi fényben interaktívak; 2 s utófény csak
  vizuális. Szünet, kitakarás és fényváltás célzott tesztje.
- [ ] Tekercsekhez rendelt ismeretlen alaprajzok/titkos kapcsolatok
  megjelenítése; ismert, de még nem meglátogatott szobák külön jelölése.
- [x] A térképen belépéskor felfedezettként jelölt szobák megjelenítése.
- [x] Egyedi JSON-térképpozíciók és a térkép előtti v1 mentések explicit,
  kizárólag a hozzáadott metadata hiányát elfogadó, teljesen validált migrációja.

**Kész, ha:** a bejárás és a visszatérés során a térkép és a szobák állapotai
konzisztensek, a kitakarás közös, és az utófény vagy szobavilágítás nem teszi
interaktívvá a rejtett nyomokat aktív kézi fény nélkül.

### 5. mérföldkő — Reaktív felület, lokalizáció és audio

**Cél:** A játék minden alap állapota elérhető és érthető három nyelven.

- [ ] Menü, szünet, beállítások és eredményképernyő.
- [ ] Magyar, angol és német típusos szótár.
- [ ] Nyelvváltás aktív játék közben újraindítás nélkül.
- [ ] Howler-alapú zene és hangeffekt-kezelés.
- [ ] Külön zene- és effekt hangerő, mute és tab-elrejtési szünet.
- [ ] Billentyűzet-, egér- és touch-kezelések súgója.
- [ ] Alap hozzáférhetőségi beállítások és fókuszkezelés.
- [ ] Csökkentett mozgás: rázkódás, forgó örvény és pulzálás helyett
  visszafogott/statikus jelzések; későbbi filmszerű jelenetek is ezt követik.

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
- [ ] Perspektívás rúnacsoportok: validált nézőpont-zóna, célirány,
  szögtűrés és minden töredék egyidejű megvilágítása.
- [ ] Külön visszahelyező és végzetes csapdák; a visszahelyezés nem ad vissza
  időt/állapotot, a kudarc a teljes mentési szabályt használja.
- [ ] Árnyékkapuk: csak kézi fényre záródnak, játékosra záródás végzetes;
  előzetes figyelmeztetés és kitakarási/ütközési tesztek.
- [ ] Közeli, aktív fáklyás interakcióval azonnali és végleges
  viaszpecsét-/pókháló-eltávolítás.
- [ ] Feladványállapotok és időzítők mentési/visszaállítási tesztje.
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
- [ ] Első játékindításkor automatikus, átugorható, menüből újranézhető
  variálható intro; mentésbetöltés/újrapróbálás nem indítja.
- [ ] Küldetésvégi győzelmi tánc és portálátmenet, nem minden ajtóátlépéskor.
- [ ] Filmszerű jelenetek csökkentett mozgású változata, hang/tween/időzítő
  leállítása átugráskor és kilépéskor; csak ellenőrzött Phaser 4 API-k.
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
- [x] Pause/újraindítás.
- [x] Mozgási egységtesztek és böngészős ütközési tesztek.

### Sprint B — Végigjátszható ciklus

- [x] Két összekötött szoba, kulcsos ajtó és kétirányú szobaváltás.
- [x] Szobakapcsoló, világítás és a szobaállapotok megőrzése.
- [x] Küldetéscélok, teljes és részleges eredmény jóváhagyott szabályokkal.
- [x] Egyszerű imperatív HUD.
- [x] Eredményképernyő és E2E tesztek a bejárásra és a befejezésekre.
- [x] Küldetésóra, bónuszok, kézi mentés, szobabelépési pillanatkép és
  teljes visszaállítás; célzott szünet- és mentésbiztonsági tesztek.

### Sprint C — Adatvezérelt pálya

- [x] Zod séma.
- [x] Az első több szobás pálya JSON-be költöztetése és a kulcsszabály
  validálása.
- [x] `BootScene` és validációs hibák.
- [x] Pályabetöltési, kapcsolati és kulcs–ajtó tesztek.
- [x] Küldetésidő/bónuszok validálása és verziózott mentésséma.

## Játéktervezési döntések

Az alapvető döntéseket a [játékmeneti szabályok](./gameplay-rules.hu.md)
tartalmazzák. A részletes [feladványterv](../plan/docs/gameplay-and-transitions.md)
felsorolja a még nyitott finomhangolási és kezelési kérdéseket. A konkrét
pályaidők, bónuszok és nézőpont-tűrések pályatervezési adatok; nem
hallgatólagos, minden pályára érvényes konstansok.

## Következő konkrét lépés

A **Sprint C / 3. mérföldkő** a jelenlegi mechanikákra lezárt:
validált JSON-pályák, közös megszakítható betöltő, BootScene és explicit hibák.
A 4/A térkép elkészült; a következő fő lépés a **4/B közös fénykitakarás**. A 2. mérföldkőből
az egyszerű animált szobaváltás továbbra is nyitott. Fáklya, rejtett nyomok,
feladványok és filmszerű látvány még nincsenek implementálva.
