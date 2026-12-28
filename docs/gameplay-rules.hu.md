# Sketchplorer — Játékmeneti döntések és szabályok

[English version](./gameplay-rules.md)

Ez a dokumentum rögzíti a **Sketchplorer** jóváhagyott játékmeneti szabályait, nem a jelenlegi prototípus funkciólistáját. A részletes [feladvány- és látványterv](../plan/docs/gameplay-and-transitions.md) ezekre épül; a még nyitott részleteket külön jelöli. A fokozatos megvalósítást a [fejlesztési ütemterv](./development-roadmap.hu.md) követi.

---

## 1. Nézőtér, kamera és szobaváltás

- **Statikus szobanézet:** Minden helyiség fix virtuális felbontású (`1280×720`) statikus nézetben jelenik meg, kamera-pásztázás nélkül. Egy teljes szoba alaprajza mindig befér a képernyőre.
- **Szobaváltás:** A nyitott ajtókon áthaladva a játékos átlép a szomszédos szobába, és bármikor vissza is térhet a korábbi helyiségekbe.
- **Állapotmegőrzés (`RoomState`):** A szobákban bekövetkezett változások (kinyitott ajtók, felvett kulcsok és nyomok, felkapcsolt világítás) a teljes küldetés alatt megmaradnak.
- **Átmenetek:** Normál ajtóátlépéskor rövid, semleges sötét átmenet történik, nem győzelmi tánc. A filmszerű intro kamerája mozoghat; ez nem változtat a statikus játékszoba szabályán.

---

## 2. Felfedezettség és térképrendszer

- **Felfedezett szoba feltétele:** Egy szoba akkor válik felfedezetté, amikor a játékos **belép** a helyiségbe.
- **Térkép (`Tab`):** Külön sarok-minitérkép helyett egyetlen, gombnyomásra megnyitható teljes térkép (áttekintő nézet) segíti a tájékozódást. `M` a némítás.
- **Térképi megjelenítés:**
  - Alapértelmezésben a térkép a már **felfedezett (meglátogatott) szobákat** rajzolja ki.
  - A felfedezett szobákból nyíló, még fel nem fedezett szobák felé vezető átjárókat (nyitott vagy zárt ajtókat) **kérdőjellel / ismeretlen jelöléssel** tünteti fel, hogy a játékos lássa a lehetséges továbbhaladási irányokat.
  - Egy tekercs a hozzá rendelt ismeretlen szobák alaprajzát és titkos kapcsolatait is felfedheti. Ezek **ismert, de nem meglátogatott** jelölést kapnak; a tekercs nem világítja meg vagy aktiválja a szoba objektumait.

---

## 3. Ajtók, kulcsok és szobakapcsolók

- **Kulcsok működése:**
  - Egy kulcs **egyszer használatos**: a hozzá tartozó zárt ajtó kinyitásakor elhasználódik (eltűnik az eszköztárból).
  - A kinyitott ajtók **nyitva maradnak**, nem záródnak vissza, így a játékos nem tudja véletlenül kizárni magát.
  - A zárt küldetéskijáratot a saját, hozzá rendelt egyszer használatos kulcs
    nyitja. A főcél teljesítése és a szobavilágítás nem nyitja ki. A kijutáshoz
    a teljesített főcél és a nyitott kijárat egyaránt szükséges.
- **Szobán belüli kulcsszabály (validációs követelmény):** Ha egy szobában zárt ajtó található, ugyanabban a szobában legalább egy olyan kulcsnak elérhetőnek kell lennie, amely annak a szobának valamelyik zárt ajtaját nyitja.
  Minden kulcs csak a saját szobájának ajtajára vagy kijáratára hivatkozhat.
  Másik szoba kapujához tartozó kulcsot nem támogatunk; ez a korábbi ötlet
  egyelőre elhalasztott.
- **Szobavilágítás és kapcsolók:**
  - A villanykapcsoló nem kötelező eleme minden szobának (így tervezhetők kifejezetten sötét helyiségek is).
  - Ahol van kapcsoló, ott a felkapcsolás után a szobavilágítás **tartósan égve marad** (kivéve, ha egy adott pálya feladványa kifejezetten sötétséghez kötött mechanikát igényel).
  - **Fontos szabály:** A szobavilágítás felkapcsolása önmagában **nem fedi fel a rejtett nyomokat**; azokra továbbra is az aktív kézi fény szabálya vonatkozik.

---

## 4. Zseblámpa, fáklya és rejtett nyomok

- **Kézi fények:** A zseblámpa 240 px hatótávú kúp, a fáklya 140 px sugarú körfény. Mindkettő felfedhet nyomokat; a közvetlen aura és a szobavilágítás nem.
- **Kitakarás:** A falak, zárt ajtók és minden tömör ütköző akadály blokkolja a fényt. A látvány és a logikai megvilágításvizsgálat ugyanazt a szabályt használja.
- **Környezeti emlékezet:** A még be nem világított környezet fekete; a korábban megvilágított hétköznapi környezet halványan megmarad szobaváltás után is. Ez nem őriz rejtett jeleket/tárgyakat, és nem helyettesíti a térkép belépésalapú felfedezettségét.
- **Idő, nem energia:** Az alapjáték kötelező küldetésórát használ (lásd 7. szakasz); az óra kikapcsolt kézi fény mellett is fogy.
- **Rejtett nyomok („láthatatlan tinta”) és tárgyak:**
  - Kétlépcsős interakció: a titkos jelek, csapdafigyelmeztetések és térképdarabok aktív, kitakarás nélküli **kézi fényben** láthatók és interaktívak.
  - Megvilágított állapotban a játékos odasétálással (vagy kattintással) gyűjtheti be, illetve aktiválhatja őket.
  - A fény elfordítása után **2 másodperces, kizárólag vizuális utófény** maradhat. Ez nem enged begyűjtést vagy aktiválást, és nem teljesíti a feladvány megvilágítási feltételét.

---

## 5. Küldetéscélok és befejezési feltételek

A pálya befejezése kétféle eredménnyel zárulhat:

- **Részleges befejezés (Kijutás):** A játékos teljesíti a kötelező főcélt (pl. megtalálja a főkulcsot) és eléri a kijáratot.
- **Teljes befejezés (100%-os felderítés):** A játékos teljesíti a kötelező főcélt, eléri a kijáratot, **és** begyűjti a pályán elrejtett összes opcionális kincset, titkos nyomot vagy térképdarabot is.
- **Sikerjelenet:** Győzelmi tánc és portálátmenet csak a küldetés végén indul, majd eredményképernyő következik.
- **Intro:** Csak az első játékindításkor automatikus, mindig átugorható, menüből újranézhető. Mentésbetöltés és újrapróbálás nem indítja el. Csökkentett mozgású megjelenítés is szükséges.

---

## 6. Saját rajzok és ütközési szabályok (Sketch Studio)

- **Egységes fizikai ütközőtest (Hitbox):** A játékos által rajzolt vagy feltöltött karakter képpontjaitól függetlenül az ütközésvizsgálat minden karakter esetében egy **fix sugarú körrel** (`r = 9 px` a virtuális térben) történik.
- **Vizuális illesztés:** A feltöltött rajz automatikusan ehhez a befoglaló mérethez skálázódik, így a játékos grafikai stílusa nem befolyásolja a mozgási sebességet vagy a falréseken való áthaladást.
- **Animáció:** A skálázás és forgatás csak a külön vizuális objektumra hat; a fizikai ütközőtest változatlan.
- **Pályamegosztás:** Az egyéni pályák helyben (`localStorage`) tárolódnak, és szabványos **JSON export/import** formátumban megoszthatók más játékosokkal.

---

## 7. Küldetésóra, csapdák, mentés és újrapróbálás

**Megvalósított szelet:** az első küldetés 60 másodpercről indul, első szobájában
`(500, 500)` helyen egy +15 másodperces bónusszal. Szünet és háttérlap alatt
a szimuláció áll; a mentés folytatása és az újrapróbálás szüneteltetve indul.
A kézi mentés és a szobabelépési pillanatkép minden jelenlegi szobaállapotot
visszaállít. Legfeljebb 15 másodpercnél piros HUD-pulzus és finom lámpapislákolás
figyelmeztet; csökkentett mozgásnál egyik sem animálódik. Kulcsfelvételkor a
zárt kapu feloldhatóságot jelez, továbbra is odasétáláskor nyílik.
Az áttekintő térkép a meglátogatott alaprajzokat, kapukat és világítást mutatja;
nézése szüneteltet, menthető, bezárása nem oldja fel a korábbi szünetet.
Az alábbi tekercses térképfelfedés, csapdák, animált átmenetek, környezeti emlékezet és feladványok
tervek maradnak; állapotukkal a verziózott mentést megvalósításkor bővíteni kell.

- **Közös óra:** Egy kötelező visszaszámláló a teljes több szobás küldetésre; pozitív kezdőideje validált pályaadat. A 90 s nem általános alapérték.
- **Időbónusz:** Pályaadat szerinti pozitív időt ad; minden objektum egyszer vehető fel az aktuális küldetésállapotban. A +15 s csak példa.
- **Szünet:** Szünetmenü, háttérbe tett lap, térkép és jelenetátmenet alatt a teljes játékszimuláció, az óra és az utófény áll.
- **Kudarc:** Időlejárat és végzetes csapda kudarcot okoz, az oknak megfelelő lokalizált üzenettel.
- **Visszahelyező csapda:** A szoba belépési pontjára helyez, de nem állít vissza megszerzett állapotot vagy időt.
- **Kézi mentés:** Küldetésenként egy helyi, tartós mentés készíthető játék közben, szünetben és térképen; siker, kudarc és átmenet alatt nem. Böngészőbezárás után a menüből folytatható.
- **Teljes pillanatkép:** Aktuális szoba, pozíció, idő, leltár, kézi fény típusa/kapcsolási állapota/iránya, minden szoba ajtói, kapcsolói, nyomai, feladványai és időzítői, felfedezettsége, környezeti emlékezete és bónuszfelvételei együtt mentendők/visszaállítandók.
- **Automatikus pont:** Minden szobába belépés után, az ottani játék előtt a teljes küldetésállapotról pillanatkép készül, az első szobában is.
- **Újrapróbálás:** A kézi mentést állítja vissza, ha van; egyébként az aktuális szoba belépési pillanatképét. Nem csak az aktuális szoba áll vissza.
- **Mentésbiztonság:** Verziózott és validált adat; hibás/inkompatibilis adat vagy mentési hiba explicit lokalizált jelzést kap. Sikertelen mentés nem írhatja felül a korábbi érvényes mentést.

## 8. Jóváhagyott feladványfeltételek

- **Perspektívás rúnák:** Pályaadat szerinti nézőpont-zóna, célirány/szögtűrés és minden csoporttag egyidejű aktív megvilágítása szükséges; a világítás önmagában nem elég.
- **Árnyékkapu:** Csak az aktív kézi fény zárja, aura/szobavilágítás nem. Játékosra záródás végzetes csapda; előre érthető figyelmeztetés szükséges.
- **Hőinterakció:** Közeli interakció aktív, kitakarás nélküli fáklyafényben azonnal és végleg eltávolítja a viaszpecsétet/pókhálót.
- **Tekercses titkos átjáró:** A tekercs térképi információt ad; az átjáró felfedéséhez továbbra is aktív kézi fény kell.

## 9. A tervezési döntések összefoglaló táblázata

| Kérdéskör | Jóváhagyott döntés |
| :--- | :--- |
| **1. Felfedezett szoba** | Belépéskor válik felfedezetté. |
| **2. Térkép megjelenítése** | Nagy térkép (`Tab`); tekercs ismeretlen alaprajzot is felfedhet, de nem számít belépésnek. |
| **3. Befejezési feltételek** | Főcél + kijárat = részleges; ezek + összes opcionális kincs/nyom = teljes befejezés. |
| **4. Kulcsok és ajtók** | 1 kulcs = 1 ajtó (elfogy); a kinyitott ajtók nyitva maradnak. |
| **5. Szobakapcsolók** | Nem kötelező minden szobában; felkapcsolva égve marad; a rejtett nyomokat nem váltja ki. |
| **6. Szobanézet** | Statikus nézet szobánként (`1280×720`), ajtónál szobaváltással. |
| **7. Küldetésóra** | Kötelező, közös, kikapcsolt lámpánál is fogy; kezdőidő és bónuszok pályaadatok. |
| **8. Rejtett nyomok** | Kézi fényben interaktívak; 2 s utófény csak vizuális; tömör akadályok kitakarnak. |
| **9. Egyéni pályák** | Helyi mentés + JSON fájl export/import. |
| **10. Saját rajz hitboxa** | Fix sugarú kör (`r = 9 px`), függetlenül a rajz alakjától. |
| **11. Mentés és retry** | Teljes küldetés-pillanatkép; kézi mentés, hiányában aktuális szobabelépési pont. |
| **12. Csapdák** | Külön visszahelyező és végzetes; árnyékkapu rázáródása végzetes. |
