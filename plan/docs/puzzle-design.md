# Sketchplorer – Láthatatlan Tinta és Fénymechanikai Feladványok

Ez a dokumentum a **Sketchplorer** alapvető játékmechanikai feladványait és vizuális irányelveit rögzíti, amelyek a dinamikus fénykúp (`LightCone`), a sötétség (`FogOfWarSystem`) és a láthatatlan tinta (`HiddenClue`) interakciójára épülnek.

---

## 1. Vizuális alapelv: „Félátlátszó sötétség” (Ambient Visibility)

A teljes vaksötét (`#000000`) helyett a szoba alaprajza, a falak kontúrjai és a tereptárgyak **10–15%-os láthatósággal (halvány ceruzavázlatként)** derengenek a sötétben is:
* **Játékélmény:** A játékos nem akad el frusztráló módon a láthatatlan sarkokban, és érzékeli a tér arányait.
* **Láthatatlan tinta:** A rejtett rúnák, csapdák és titkos átjárók **0%-os láthatósággal** rendelkeznek a sötétben – kizárólag a fénycsóva (`240 px`) belsejében jelennek meg.

---

## 2. Feladványtípusok és mechanikák

### A. Összeálló rúnák (Perspektíva és távolság)
* **Működés:** Egy kód vagy szimbólum két részre van bontva (pl. egyik fele egy tereptárgyon/ládán, a másik a mögötte lévő falon).
* **Megoldás:** A játékosnak olyan pozíciót és fénykúp-szöget kell találnia, ahol a két töredék egyszerre esik a fénycsóvába és vizuálisan összeáll.
* **Technikai igény:** `HiddenClue` entitások csoportosítása (`groupId`), amelyek aktiválódnak, ha mindkét elem egyszerre van megvilágítva (`isIlluminated === true`).

### B. Fény-érzékeny csapdák és „utófény” (Afterglow)
* **Működés:** A padlón láthatatlan tintával rajzolt csapdák (tüskék, beszakadó lapok) és biztonságos lépőkövek találhatók.
* **Megoldás:** A játékosnak pásztáznia kell maga előtt a talajt. Ha a fény elfordul, a tinta még **1.5–2 másodpercig halványan izzik (utófény)**, így van ideje átlépni a biztonságos mezőkre.
* **Büntetés:** Csapdára lépéskor a karakter visszakerül a szoba belépési pontjára (`spawnPoint`).

### C. Árnyék-kapuk és őrszemek (A sötétség mint eszköz)
* **Működés:** Speciális rajzolt őrszemek vagy kapuk, amelyek **bezáródnak / riasztanak, ha fény éri őket**.
* **Megoldás:** A játékosnak először fel kell térképeznie az útvonalat (ami rögzül a `Map (M)` nézetben), majd a fal felé fordított lámpával, sötétben kell átsurrannia mellettük.

### D. Térképtöredékek és szellemfalak (`0/3` tekercs)
* **Működés:** A szobákban elrejtett jegyzetek/tekercsek felvétele új információt rajzol a térképre (`M`), például egy áthúzott falszakaszt.
* **Megoldás:** A megjelölt falon csak a tekercs birtokában és rávilágítva jelenik meg a szaggatott vonalú titkos átjáró, amely interakcióval megnyitható.

### E. Kétfázisú fényforrások (Zseblámpa vs. Fáklya)
* **Zseblámpa (`flashlight`):** Keskeny szögű, hosszú hatótávú (`240 px`) hideg fény – távoli, falon lévő rúnák leolvasására szolgál.
* **Fáklya (`torch`):** Szélesebb, körkörös meleg fény (`140 px`) – képes „felolvasztani” a viaszpecséteket vagy elégetni a rajzolt akadályokat.

---

## 3. Fejlesztési és UI kapaszkodók (UX)

* **Vizuális nyomok a sötétben:** Gyanúsan üres falfelületek, padlórepedések vagy enyhén megcsillanó papírsarkok jelzik, hol érdemes keresgélni.
* **Audió visszajelzés (Howler.js):** Halk papírzörgés vagy mágikus zúgás, amikor a fénycsóva széle súrol egy rejtett tintanyomot.
* **Zustand állapotkezelés:** A felvett kulcsok, tekercsek (`scrollsCollected`) és az egyes szobákban már felfedett térképrészletek perzisztens tárolása.
