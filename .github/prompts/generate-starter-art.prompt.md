---
agent: 'agent'
description: 'Induló rajzolt grafikai csomag generálása Nano Banana Pro skill segítségével'
---

Olvasd el a `.github/copilot-instructions.md` fájlt, és használd a `nano-banana-pro-openrouter` skillt (`uv run ... generate_image.py`) az induló „gyári” rajzolt grafikai csomag létrehozásához.

1. **Nyers grafikák generálása (`plan/images/starter/`):**
   - **`floor-sketchbook.png` (Háttér):** Sötét indigókék/szénfekete, finoman gyűrött rajzpapír textúra halvány, kézzel húzott kréta/ceruza négyzethálóval, felülnézetből, feliratok nélkül (`1K`).
   - **`explorer-starter.png` (Főhős):** Felülnézetes, kézzel rajzolt aranyos kis felfedező robot vagy kapucnis kalandor fehér és világoskék színes ceruzával rajzolva, egyszínű fekete háttéren, középre igazítva (`1K`).
   - **`props-starter.png` (Tárgyak):** Kézzel rajzolt (fehér kréta és sárga/cián ceruza) felülnézetes játékelemek különállóan, egyszínű fekete háttéren: egy régi kulcs, egy fali villanykapcsoló, egy faláda és egy világító titkos rúna (`1K`).

2. **Runtime assetek előkészítése (`public/assets/starter/`):**
   - Készíts egy tiszta, reprodukálható előkészítő szkriptet (vagy kliensoldali feldolgozót), amely eltávolítja a fekete hátteret a figuráról és a tárgyakról, körbevágja őket, és átméretezi az új léptékhez (`24×24 px` karakter, arányos tárgyak).

3. **Integráció és ellenőrzés:**
   - Töltsd be a textúrákat a Phaser jelenetbe (`ExploreScene`) a korábbi sárga pont és egyszerű geometriai alakzatok helyére, miközben a fizikai ütközőtest (`9 px` sugár) változatlan marad.
   - Futtasd a `pnpm verify` parancsot, és igazold vissza az eredményt.
