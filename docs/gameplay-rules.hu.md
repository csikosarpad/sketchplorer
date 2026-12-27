# Sketchplorer — Játékmeneti döntések és szabályok

[English version](./gameplay-rules.md)

Ez a dokumentum rögzíti a **Sketchplorer** alapvető játékmeneti szabályait és lezárja a tervezési fázis nyitott kérdéseit. A 2. és 3. mérföldkő (több szobás küldetés és JSON pályaséma) implementációja kizárólag ezekre a jóváhagyott szabályokra épül.

---

## 1. Nézőtér, kamera és szobaváltás

- **Statikus szobanézet:** Minden helyiség fix virtuális felbontású (`1280×720`) statikus nézetben jelenik meg, kamera-pásztázás nélkül. Egy teljes szoba alaprajza mindig befér a képernyőre.
- **Szobaváltás:** A nyitott ajtókon áthaladva a játékos átlép a szomszédos szobába, és bármikor vissza is térhet a korábbi helyiségekbe.
- **Állapotmegőrzés (`RoomState`):** A szobákban bekövetkezett változások (kinyitott ajtók, felvett kulcsok és nyomok, felkapcsolt világítás) a teljes küldetés alatt megmaradnak.

---

## 2. Felfedezettség és térképrendszer

- **Felfedezett szoba feltétele:** Egy szoba akkor válik felfedezetté, amikor a játékos **belép** a helyiségbe.
- **Térkép (`M` vagy `Tab`):** Külön sarok-minitérkép helyett egyetlen, gombnyomásra megnyitható teljes térkép (áttekintő nézet) segíti a tájékozódást.
- **Térképi megjelenítés:**
  - A térkép kizárólag a már **felfedezett (meglátogatott) szobákat** rajzolja ki.
  - A felfedezett szobákból nyíló, még fel nem fedezett szobák felé vezető átjárókat (nyitott vagy zárt ajtókat) **kérdőjellel / ismeretlen jelöléssel** tünteti fel, hogy a játékos lássa a lehetséges továbbhaladási irányokat.

---

## 3. Ajtók, kulcsok és szobakapcsolók

- **Kulcsok működése:**
  - Egy kulcs **egyszer használatos**: a hozzá tartozó zárt ajtó kinyitásakor elhasználódik (eltűnik az eszköztárból).
  - A kinyitott ajtók **nyitva maradnak**, nem záródnak vissza, így a játékos nem tudja véletlenül kizárni magát.
- **Szobán belüli kulcsszabály (validációs követelmény):** Ha egy szobában zárt ajtó található, ugyanabban a szobában legalább egy olyan kulcsnak elérhetőnek kell lennie, amely annak a szobának valamelyik zárt ajtaját nyitja.
- **Szobavilágítás és kapcsolók:**
  - A villanykapcsoló nem kötelező eleme minden szobának (így tervezhetők kifejezetten sötét helyiségek is).
  - Ahol van kapcsoló, ott a felkapcsolás után a szobavilágítás **tartósan égve marad** (kivéve, ha egy adott pálya feladványa kifejezetten sötétséghez kötött mechanikát igényel).
  - **Fontos szabály:** A szobavilágítás felkapcsolása önmagában **nem fedi fel a rejtett nyomokat**; azokra továbbra is az aktív fénykúp szabálya vonatkozik.

---

## 4. Zseblámpa, fáklya és rejtett nyomok

- **Lámpaenergia:** Az alap játékmenetben (2–3. mérföldkő) a zseblámpa/fáklya **nem merül le** (végtelen üzemidejű), hogy a felfedezés és a logikai feladványok megoldása ne váljon frusztrálóvá. Később opcionális játékmódként vagy magasabb nehézségi fokozaton bevezethető az energiafogyasztás.
- **Rejtett nyomok („láthatatlan tinta”) és tárgyak:**
  - Kétlépcsős interakció: a titkos jelek, csapdafigyelmeztetések és térképdarabok csak akkor válnak láthatóvá és interaktívvá, ha rájuk esik a játékos aktív **fénykúpja**.
  - Megvilágított állapotban a játékos odasétálással (vagy kattintással) gyűjtheti be, illetve aktiválhatja őket.

---

## 5. Küldetéscélok és befejezési feltételek

A pálya befejezése kétféle eredménnyel zárulhat:

- **Részleges befejezés (Kijutás):** A játékos teljesíti a kötelező főcélt (pl. megtalálja a főkulcsot) és eléri a kijáratot.
- **Teljes befejezés (100%-os felderítés):** A játékos eléri a kijáratot, **és** begyűjti a pályán elrejtett összes opcionális kincset, titkos nyomot vagy térképdarabot is.

---

## 6. Saját rajzok és ütközési szabályok (Sketch Studio)

- **Egységes fizikai ütközőtest (Hitbox):** A játékos által rajzolt vagy feltöltött karakter képpontjaitól függetlenül az ütközésvizsgálat minden karakter esetében egy **fix sugarú körrel** (`r = 14 px` a virtuális térben) történik.
- **Vizuális illesztés:** A feltöltött rajz automatikusan ehhez a befoglaló mérethez skálázódik, így a játékos grafikai stílusa nem befolyásolja a mozgási sebességet vagy a falréseken való áthaladást.
- **Pályamegosztás:** Az egyéni pályák helyben (`localStorage`) tárolódnak, és szabványos **JSON export/import** formátumban megoszthatók más játékosokkal.

---

## 7. A tervezési döntések összefoglaló táblázata

| Kérdéskör | Jóváhagyott döntés |
| :--- | :--- |
| **1. Felfedezett szoba** | Belépéskor válik felfedezetté. |
| **2. Térkép megjelenítése** | Csak nagy térkép (`M`/`Tab`); a meglátogatott szobákat és az ismeretlen ajtók irányát mutatja. |
| **3. Befejezési feltételek** | Kijárat elérése = részleges; kijárat + összes opcionális kincs/nyom = teljes befejezés. |
| **4. Kulcsok és ajtók** | 1 kulcs = 1 ajtó (elfogy); a kinyitott ajtók nyitva maradnak. |
| **5. Szobakapcsolók** | Nem kötelező minden szobában; felkapcsolva égve marad; a rejtett nyomokat nem váltja ki. |
| **6. Szobanézet** | Statikus nézet szobánként (`1280×720`), ajtónál szobaváltással. |
| **7. Lámpaenergia** | Alapértelmezetten végtelen (nem fogy); későbbi opcionális bővítés. |
| **8. Rejtett nyomok** | Csak az aktív fénykúpban láthatók és aktiválhatók/begyűjthetők. |
| **9. Egyéni pályák** | Helyi mentés + JSON fájl export/import. |
| **10. Saját rajz hitboxa** | Fix sugarú kör (`r = 14 px`), függetlenül a rajz alakjától. |
