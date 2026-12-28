# Sketchplorer – Játékmenet, Fénymechanikák és Jelenetátmenetek

Ez a dokumentum a **Sketchplorer** alapvető játékmechanikai feladványait, az időlimites kihívásokat, a karakteranimációkat (egyedi rajzokhoz), valamint a dinamikus, variálható intro és pályaátmenetek vizuális és technikai irányelveit rögzíti.

**Státusz:** egyeztetett fejlesztési terv, nem a jelenlegi prototípus funkciólistája.
Az implementált szelet külön indítható két szobás prototípus:
kulcsfelvétel, egyszeri ajtónyitás, állapotmegőrző visszatérés, tartós
szobakapcsolók, kötelező ereklye, opcionális kincs, főcélhoz kötött kijárat és
részleges/teljes eredmény friss újrajátszással. A tárgyak odasétálással
aktiválhatók, nem láthatatlan tintás nyomok. A játékos, kulcs, tekercs,
fiola/láda és fal nélküli ki/be kapcsoló rajzolt, átlátszó atlaszból jelenik meg;
képkiválasztás és színezés pályaadat, az ütközési méretek nem változtak.
A kapuknak nyitott/zárt rajza, a falaknak ismétlődő kőtextúrája van.
A második szoba kijáratát a saját kulcsa nyitja; a tekercs csak befejezési feltétel. A
közös óra, egyszeri bónusz, teljes jelenlegi küldetésmentés és újrapróbálás
elkészült. Az első küldetés kezdőideje 60 mp, első szobájában `(500, 500)`
helyen egy +15 mp-es bónusszal. Mentésfolytatás és újrapróbálás szüneteltetve
indul. A kézi mentés tartós, a szobabelépési pont futás közben memóriában él.
Kulcsfelvételkor a még zárt kapu feloldhatóságot jelez; a valódi nyitás továbbra
is odasétáláskor történik. A 4/A áttekintő térkép a meglátogatott alaprajzokat,
kapu- és világításállapotot mutatja, ismeretlen szomszédot `?` jelöl,
szüneteltet és menthető; `Tab`/HUD-gomb nyitja, `Esc` bezárja.
Tekercses térképfelfedés, csapdák, környezeti emlékezet,
fényfeladványok és filmszerű mechanikák még nem készültek el; a mentés nem
tartalmaz ezekhez működést sugalló üres helyettesítő állapotokat.
A jóváhagyott szabályokat a [játékmeneti döntések](../../docs/gameplay-rules.hu.md),
a megvalósítás sorrendjét a [fejlesztési ütemterv](../../docs/development-roadmap.hu.md)
tartalmazza. A koncepcióképek hangulati referenciák, nem kötelező képpontos minták.

---

## 1. Vizuális alapelvek: Sötétség és Fényforrások

### A. Felfedezési emlékezet (Játékbeli nézet)
* **Még be nem világított terület:** Teljes vaksötét (`#000000`).
* **Korábban bevilágított környezet:** A hétköznapi környezet halványan látható marad a fény elfordítása után, szobaváltás után is. Ez nem őrzi meg a rejtett jeleket, tárgyakat vagy titkos átjárók láthatóságát.
* **Két külön nyilvántartás:** A környezet megvilágítási emlékezete nem azonos a térkép szobafelfedezettségével; egy szoba csak belépéssel válik meglátogatottá.
* **Közvetlen aura:** A karakter körül egy nagyon szűk, halvány derengés látható, hogy közvetlen közelről ne akadjon el a falakban.
* **Láthatatlan tinta (`HiddenClue`):** A rejtett rúnák, csapdafigyelmeztetések és titkos átjárók kizárólag az aktív kézi fényben jelennek meg, a lent definiált rövid utófény kivételével. A tényleges csapda működése nem függ attól, hogy látható-e.
* **Kitakarás:** A falak, zárt ajtók és minden tömör ütköző akadály blokkolja a fényt. A grafikai megvilágítás és a feladványok megvilágításvizsgálata ugyanazt a kitakarási szabályt használja.
* **Felfedés:** A zseblámpa és a fáklya is felfedhet és aktiválhat nyomokat; az aura és a szobavilágítás nem.

### B. Kétféle kézi fényforrás
* **Zseblámpa (`flashlight`):** Keskeny szögű, hosszú hatótávú (`240 px`) hideg fénycsóva – távoli falon lévő rúnák leolvasására és folyosók pásztázására szolgál.
* **Fáklya (`torch`):** Szélesebb, körkörös meleg fény (`140 px`) – képes „felolvasztani” a viaszpecséteket és elégetni a rajzolt pókhálókat.
* **Hőinterakció:** Az aktív, kitakarás nélküli fáklyafényben, közeli interakcióval a pecsét/pókháló azonnal és végleg eltűnik; nem kell folyamatosan melegíteni.
* **Kezelés:** A fényforrásváltás és a ki-/bekapcsolás külön művelet; konkrét billentyűik és touch-kezelésük még egyeztetendő. A kikapcsolás nem állítja meg a küldetésórát.

---

## 2. Feladványtípusok és mechanikák

### A. Összeálló rúnák (Perspektíva és távolság)
* **Működés:** Egy kód vagy szimbólum két részre van bontva (pl. egyik fele egy ládán, a másik a mögötte lévő falon).
* **Megoldás:** A játékos a pályaobjektumban megadott nézőpont-zónában áll, a megadott célirányba világít a szögtűrésen belül, és a csoport minden töredékét egyszerre, kitakarás nélkül megvilágítja. Az egyidejű `isIlluminated === true` önmagában nem elég.
* **Geometria:** A nézőpont-zóna, célirány és szögtűrés validált pályaadat; az artwork ehhez illeszkedik. Nem általános képfelismerést vagy képi vetületillesztést számolunk.

### B. Fény-érzékeny csapdák és „utófény” (Afterglow)
* **Működés:** A padlón láthatatlan tintával rajzolt tüskék/csapdák és biztonságos lépőkövek találhatók.
* **Utófény:** Miután az aktív fény elfordul, a jel **2 másodpercig halványan izzik**. Ez csak vizuális emlék: nem enged begyűjtést/aktiválást, és nem helyettesíti a feladvány aktív megvilágítási feltételét. Újabb megvilágítás után újraindulhat.
* **Visszahelyező csapda:** A karakter visszakerül az aktuális szobába belépés pontjára, de a megszerzett állapot nem áll vissza, és az óra nem töltődik újra.
* **Végzetes csapda:** Kudarcot okoz; az újrapróbálás a mentési szabály szerint állítja vissza a küldetést.

### C. Árnyék-kapuk és őrszemek (A sötétség mint eszköz)
* **Működés:** Speciális rajzolt őrszemek vagy kapuk, amelyek **bezáródnak, ha fény éri őket**.
* **Fényfeltétel:** Csak a kitakarás nélküli, aktív kézi fény zárja a kaput; az aura és a szobavilágítás nem.
* **Megoldás:** Először fel kell térképezni az utat (`Tab`), majd a lámpát elfordítva vagy kikapcsolva sötétben kell átsurranni. A körfáklya elfordítása nem segít: ki kell kapcsolni vagy zseblámpára kell váltani.
* **Rázáródás:** Ha a kapu a játékos ütközőtestére záródik, végzetes csapdaként kudarcot okoz. A zónát és fényérzékenységet előre érthető figyelmeztetésnek kell jeleznie.

### D. Térképtöredékek és szellemfalak (`0/3` tekercs)
* **Működés:** A tekercsek felvétele új információt rajzol a térképre (`Tab`), például egy áthúzott falszakaszt. A tekercshez rendelt információ ismeretlen szobák alaprajzát és titkos kapcsolatait is megmutathatja.
* **Ismert, de nem meglátogatott:** A tekercsből ismert szoba külön jelölést kap; csak tényleges belépéssel lesz meglátogatott. A tekercs nem mutat automatikusan minden pályaadatot, nem világítja meg a szobát, és nem aktiválja a titkos átjárót.
* **Megoldás:** A megjelölt falon a tekercs birtokában és rávilágítva megjelenik a szaggatott vonalú titkos átjáró.

---

## 3. Küldetésidő és Feszültségkeltés

* **Kötelező küldetésóra:** Az alapjátékban egyetlen közös visszaszámláló tartozik a teljes, több szobás küldetéshez. A pozitív kezdőidőt a validált pálya-JSON határozza meg; `01:30` csak példa.
* **Nem akkumulátor:** Az óra a kézi fény kikapcsolása mellett is fogy; nem külön fáklyaüzemanyag vagy lámpaenergia.
* **Szünet:** A szünetmenü, háttérbe tett böngészőlap, megnyitott térkép és jelenetátmenetek alatt az óra, mozgás, feladványidők és utófény is áll.
* **Lejárat:** `00:00` esetén kudarc következik; az újrapróbáláskor a mentett idő is visszaáll.
* **Utolsó 15 másodperc (Vizuális és hangjelzések):**
  * A felső HUD-on az óra pirosra vált és pulzál.
  * A fénykúp sugara enyhén pislákolni kezd (`80%–100%` között ingadozik), a sötétség pedig közelebb húzódik.
  * Howler.js halk, gyorsuló ketyegést vagy pattogást játszik le.
* **Idő-bónuszok:** A nehezebb szobákban fénylő tintacseppek vagy elemek jutalmazhatják a felfedezést. Mennyiségük pályaadat; `+15 mp` csak példa. Minden objektum egyszer vehető fel az aktuális küldetésállapotban; mentésbetöltés az órával együtt a felvételi állapotot is visszaállítja.

### Mentés és újrapróbálás
* **Kézi mentés:** Küldetésenként egy helyi, tartós mentés készíthető játék közben, szünetben és térképnézéskor. Kudarc, siker és átmenet alatt nem készülhet. Böngészőbezárás után a menüből folytatható.
* **Teljes pillanatkép:** A mentés a teljes küldetés konzisztens állapotát tartalmazza: aktuális szoba, pozíció, óra, leltár, kézi fény típusa/kapcsolási állapota/iránya, minden szoba ajtói, nyomai, feladványai és időzítői, kapcsolói, felfedezettsége, környezeti emlékezete és felvett bónuszai. Nem csak az aktuális szoba áll vissza.
* **Automatikus visszaállási pont:** Minden szobába belépéskor a belépés utáni teljes küldetésállapotról pillanatkép készül, még az új szobában történő játék előtt.
* **Újrapróbálás:** Ha van kézi mentés, az áll vissza; különben az aktuális szobába belépés pillanatképe. Az első szoba belépése is visszaállási pont.
* **Mentéshiba:** Hibás, inkompatibilis vagy nem menthető adatnál lokalizált hiba szükséges; sikertelen mentés nem írhatja felül a korábbi érvényes mentést.

---

## 4. Egyedi karakterek animálása (Statikus rajzok életre keltése)

Mivel a `Sketch Studio`-ban készült karakterek egyetlen statikus képből állnak, **Phaser 4 Tweens és FX szűrők** keltik őket életre sprite sheet nélkül:
* **Lélegzés / Kézzel rajzolt hatás (Idle):** Folyamatos, enyhe `scale` (`0.98–1.02`) és `angle` (`±1.5°`) rezgés.
* **Squash & Stretch (Ugrálás és tánc):** A `scaleX` és `scaleY` ellentétes nyújtásával gumiszerű, rajzfilmes mozgás jön létre.
* **Elszürkülés (Vereség esetén):** A Phaser 4 ColorMatrix szűrőjével a feltöltött rajz elszürkül. A pontos API-t a telepített Phaser 4 dokumentációjából kell ellenőrizni; a Phaser 3 `preFX` példája nem használható.
* **Fix fizika:** Minden skálázás és forgatás külön vizuális objektumra hat, nem a fix `9 px` sugarú fizikai ütközőtestre.
* **Csökkentett mozgás:** A rázkódás, forgó örvény és pulzálás helyett visszafogott/statikus jelzések választhatók.

---

## 5. Jelenetek és Átmenetek (Intro, Siker, Kudarc)

### A. Filmszerű, variálható Intro jelenet (`IntroScene` – „Vázlatfüzet-örvény”, ~6–8 mp)
A jelenet valós időben épül fel a Phaser 4 motorral (`Skip >>` gombbal mindig átugorható), így a gyerek saját rajza szerepel benne. **Csak az első játékindításkor jelenik meg automatikusan**, később a menüből újranézhető; mentésbetöltés és újrapróbálás nem játssza le. A variációk az intro lejátszásakor választhatók:

1. **Belépés a rajzlapra (0–2.5 mp):** Világos, négyzethálós vázlatfüzet-háttéren megjelenik a karakter (*„Egy átlagos délután a vázlatfüzet lapján...”*).
   * *Variálható belépő (`entrance`):* Vidám ringatózó séta (`walk`), papír-ejtőernyős lebegés felülről (`parachute`), vagy gumilabda-szerű pattogás (`bounce`).
2. **A véletlenszerű baleset és a fénylő tintafolt (2.5–4.5 mp):** Valami megnyitja a ciánkék tintaörvényt, a karakter meglepetten hátraugrik, feje fölött rajzolt `!` jelenik meg (*„Hoppá! Mi ez a fénylő tintafolt?!”*).
   * *Variálható kiváltó ok (`trigger`):* Felboruló tintásüveg (`inkBottle`), a képbe benyúló és spirált rajzoló varázsceruza (`magicPencil`), egy véletlenül megnyomott piros „NE NYOMD MEG!” gomb (`redButton`), vagy egy rúnákkal teli papírrepülő becsapódása (`paperPlane`).
3. **Beszippantás és sötétedés (4.5–6.0 mp):** A figura pörögve (`angle: 720`, `scale: 0`) eltűnik az örvényben, a papírt pedig tintafekete sötétség önti el.
4. **Ébredés az 1. szobában (6.0–8.0 mp):** Teljes sötétségben a karakter földet ér, felkapcsolja a lámpáját, és megjelenik az alsó üzenet (*„Egy sötét, ismeretlen tintabarlangba kerültél! Keresd meg a kiutat!”*).

#### Vizuális gazdagítás és variációk (`IntroScene`):
* **Asztali kellékek (`deskProp`):** A füzet szélein véletlenszerűen cserélődő tárgyak (ceruza és radír, kakaósbögre-nyom, gémkapcsok, vonalzó).
* **Háttérfirkák (`doodle`):** Halvány ceruzás „Easter Egg” rajzok a négyzethálón (alvó cica, kis rakéta, a portálra mutató *„Erre ne menj!”* nyíl).
* **Phaser 4 filmszerű effektek:**
  * **Parallax mélység:** Eltérő sebességgel mozgó papírréteg, asztali kellékek és előtérben lebegő porszemcsék/tintafüst.
  * **Kameramozgás:** Ráközelítés az örvény megjelenésekor és enyhe képernyőrázkódás a beszippantáskor, csak a filmszerű jelenetben; a játékszoba kamerája statikus marad.
  * **Szűrők:** Ciánkék tintafény és opcionális torzítás a portál körül. Csak ellenőrzött Phaser 4 szűrő-API használható; az `addTwist()` nem beépített, igazolt API.
  * **Életciklus:** Átugrás és kilépés leállít minden introhangot, tween-t és időzítőt; a küldetésóra csak a játszható jelenetben indul.

### B. Sikeres küldetés („Fény- és Portál-átmenet”, ~3 mp)
* Csak a kötelező főcél teljesítése és a küldetéskijárat elérése után indul. Az opcionális gyűjtemény teljessége dönti el a teljes vagy részleges eredményt.
* A sötét atmoszféra megőrzése érdekében nincs világos lapozás:
1. **Győzelmi tánc (0–1.5 mp):** A nyitott ciánkék kijárati portál (`ExitPortal`) fényében a karakter `Squash & Stretch` örömugrásokat végez kézzel rajzolt csillagok és tintaszikrák közepette (*„Küldetés teljesítve!”*).
2. **Írisz-záródás (1.5–2.2 mp):** A karakter belép a portálba, a fénykúp maszkja pedig egyetlen fénylő ponttá húzódik össze körülötte (`scale -> 0`).
3. **Eredmény (2.2–3.0 mp):** Fél másodperc vaksötét után eredményképernyő jelenik meg; innen indulhat újrajátszás vagy visszatérés a menübe.
* **Normál szobaváltás:** Rövid, semleges sötét átmenet, győzelmi tánc nélkül; oda-vissza működik, megőrzi a küldetésállapotot és közben szünetelteti a szimulációt.

### C. Sikertelen küldetés (`00:00` vagy végzetes csapda)
* **Látvány:** A lámpa a földre esik és csak halványan parázslik, a karakter **elszürkül (grayscale)**, leül a földre, feje fölött rajzolt szédülő spirálok és tintafüst száll fel.
* **UI és újrapróbálás:** Alul sötét-piros szalag jelenik meg, az oknak megfelelő szöveggel (időlejárat vagy végzetes csapda), és **„Újrapróbálás”** gombbal. A teljes küldetés a fenti mentési szabály szerint áll vissza; az `R` billentyű és a reakcióidő-cél még egyeztetendő.

---

## 6. Fejlesztési és Technikai iránymutatás (Tech Stack)

* **Többnyelvűség (`src/locales/`):** Minden intro-, siker- és kudarcüzenet a `hu.ts`, `en.ts` és `de.ts` szótárakból töltődik be.
* **Audió (`Howler.js`):** Külön hangeffektek a tintasúroláshoz, a variálható intro balesetekhez, az örvényhez, a győzelmi fanfárhoz, a visszaszámláló ketyegéséhez és a fény kialvásához.
* **Állapotkezelés:** A képkockánkénti óra, fény, fizika és feladványlogika kizárólag `src/game/` alatti TypeScript osztályokban él. Zustand és `localStorage` explicit eseményekkel kap beállításokat, tartós előrehaladást és validált mentési pillanatképeket; nincs képkockánkénti store-frissítés.
* **Kezelőszervek:** `Tab` = térkép, `M` = némítás; külön minitérkép nincs.

## 7. Megvalósítási sorrend és nyitott részletek

1. **2. mérföldkő:** több szobás küldetés, közös óra, egyszeri időbónuszok, teljes mentés/visszaállítás és egyszerű eredménykezelés.
2. **3. mérföldkő:** a teljes pálya validált JSON-modellje és a már verziózott, validált mentésmodell hozzáigazítása; pozitív időértékek és érvényes hivatkozások.
3. **4. mérföldkő:** közös kitakarás, halvány környezeti emlékezet, két kézi fény, utófény és tekercses térképfelfedés.
4. **6. mérföldkő:** perspektívás rúnák, két csapdatípus, árnyékkapuk és hőinterakciók.
5. **9. mérföldkő:** filmszerű intro és küldetésátmenetek; a csökkentett mozgás a hozzáférhetőségi alapokkal együtt készül.

**Még egyeztetendő, nem hallgatólagos alapérték:** aura sugara/fényereje, emlékezeti halványság, utófény halványulási görbéje, közeli interakció távolsága, fényváltás/ki-/bekapcsolás és mentés/betöltés billentyűi/touch-felülete, normál szobaváltás időtartama. A küldetésidők, időbónuszok és perspektívafeladvány-tűrések konkrét értékei pályatervezéskor kerülnek a validált adatokba.
