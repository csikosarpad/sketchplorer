---
agent: 'agent'
description: 'Léptékváltás és nagyobb térérzet beállítása a tesztszobában'
---

Olvasd el a `docs/gameplay-rules.hu.md`, `docs/gameplay-rules.md` és `docs/development-roadmap.md` fájlokat, valamint a `.github/copilot-instructions.md` szabályait.

Állítsuk át a játék léptékét a `1280×720`-as virtuális vásznon, hogy sokkal nagyobb legyen a térérzet, és a szoba egy valódi labirintusos felfedezőtérnek hasson:

1. **Karakter és mozgás:** Csökkentsd az `Explorer` fizikai ütközési sugarát **`9 px`**-re (vizuális méret kb. `24×24 px`), a mozgási sebességét pedig állítsd **`140 px/s`** értékre.
2. **Fénykúp arányosítása:** Szűkítsd és fókuszáld a zseblámpa fénykúpját (kb. `240 px` hatótáv és `45°` nyílásszög), hogy ne világítsa be egyszerre a fél képernyőt, csak az előtted lévő folyosót vagy sarkot.
3. **Szoba-elrendezés:** Alakítsd át a tesztszobát úgy, hogy vékonyabb falakkal (`16–20 px`) belső válaszfalak, folyosók és kisebb beugrók jöjjenek létre, amelyeken a `9 px`-es karakter akadálymentesen átfér.
4. **Dokumentáció és tesztek:** Frissítsd a rögzített ütközési sugarat (`9 px`) a `docs/gameplay-rules.hu.md` és `docs/gameplay-rules.md` fájlokban, igazítsd hozzá a mozgási és ütközési egységteszteket, majd futtasd a `pnpm verify` ellenőrzést.
