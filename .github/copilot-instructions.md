# Project Rules - Sketchplorer

[Magyar változat](./copilot-instructions.hu.md)

## Architecture & Skills Alignment
- **Tech Stack:** Vite, React 19, TypeScript (strict), Phaser 4, Zustand, Howler.js, Zod.
- **Active Skills:** Follow the workspace skills (`frontend-separation`, `css-nesting`, and `nano-banana-pro-openrouter` for starter/placeholder art generation).
- **Phaser 4 & MCP Usage:** Always query the `phaser-docs` MCP server before writing Phaser 4 rendering, 2D lighting, filter, mask, physics, or dynamic texture code. Do NOT use deprecated Phaser 3 APIs or pipelines.
- **Strict Separation (`frontend-separation`):** Keep the game loop, physics, lighting, and Phaser scenes strictly inside `src/game/` using pure TypeScript classes. Never use React state or Zustand updates inside the frame loop (`update(time, delta)`).
- **CSS Standards (`css-nesting`):** Use native CSS nesting for component and HUD stylesheets (`src/game/hud.css` and React UI styles) without introducing Sass or extra CSS preprocessors.
- **Delta Time:** Use normalized `delta` for all movement, flashlight battery/torch fuel drain, flicker animations, and cooldown calculations.

## Core Gameplay & Lighting
- **Concept:** Top-down 2D exploration and escape-room puzzle game where hand-drawn characters and custom maps come to life in darkness.
- **Lighting & Fog of War:**
  - Levels start in darkness. Only the player's flashlight/torch cone and discovered light checkpoints illuminate the scene (`setLighting(true)` and unified Phaser 4 masks/filters).
  - **Invisible Ink & Clues:** Secret symbols, traps, and map fragments must remain hidden until intersected by the player's active light cone.
  - **Map:** A single toggleable overview map shows rooms discovered by entering them and marks passages to unknown rooms; there is no separate minimap. See the [gameplay decisions](../docs/gameplay-rules.md) for the detailed rules.
- **Hand-Drawn Asset Pipeline (Sketch Studio):**
  - Support both built-in starter characters/levels and user-created drawings (via browser canvas or uploaded paper photos).
  - Process uploaded sketches client-side (background removal / dematting, bounding-box trimming, optional paper-cutout outline, and torch anchor point) into clean transparent PNG textures before passing them into Phaser's texture manager.
  - Use `nano-banana-pro-openrouter` via `uv` scripts only at build/design time to generate cohesive starter pack assets under `plan/images/` before preparing runtime sprites.

## HUD, State & Viewport
- **Viewport:** Use a fixed virtual resolution (e.g. `1280x720` or `960x720`) centered and aspect-ratio scaled with letterboxing so exploration sightlines and puzzle layouts remain consistent across screens.
- **Imperative HUD:** Render the in-game HUD (light energy/battery bar, collected clues/map fragments, pause/mute controls) via imperative HTML/SVG in `src/game/GameHud.ts` styled with `src/game/hud.css`, scaled with the Phaser canvas.
- **State Bridge:** Use Zustand (`src/store/`) for persistent progression, unlocked levels, settings, and saved custom sketches/maps in `localStorage`. Synchronize meaningful events (clue found, level completed) through explicit callbacks, never per-frame.

## Levels, Validation & Localization
- **JSON Levels & Map Editor:** Define built-in levels (`public/levels/`) and custom user maps in validated JSON. Share strict Zod schemas in `src/types/` between the game runtime and the React Map Editor. Never silently ignore malformed level data.
- **Audio:** Manage audio separately from Phaser using Howler.js (`src/audio/`), pausing on tab hide/pause and supporting independent music/SFX volume and mute (`M`).
- **Localization:** Support Hungarian (`hu-HU`), English (`en-US`), and German (`de-DE`) across all UI, HUD, and error messages using typed dictionaries (`src/locales/hu.ts`, `en.ts`, `de.ts`). Allow runtime language switching without restarting an active run.

## Engineering Quality
- **TypeScript & Quality Gate:** Enable strict TypeScript (`noUnusedLocals`, `noUnusedParameters`). Maintain a single fail-fast `pnpm verify` command covering typecheck, Vitest unit/schema tests, production build, and Playwright smoke tests.
- **Verification Discipline:** Add focused regression tests for changed behavior, keep HU/EN docs aligned, and report any unrun checks or known limitations.
