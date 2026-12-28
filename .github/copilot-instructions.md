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
  - Previously illuminated ordinary environment remains dimly visible; unseen areas stay black. This memory does not reveal hidden clues or count as map discovery. Walls, closed doors, and all solid collision obstacles occlude both rendered and logical light.
  - **Invisible Ink & Clues:** Both active handheld lights (flashlight cone and radial torch) reveal and enable clues; aura and room lighting do not. The 2-second afterglow is visual only, never interactive.
  - **Map:** One overview map (`Tab`), no minimap. Entering discovers rooms; scrolls can reveal assigned unknown layouts/secret connections, marked known but unvisited. `M` controls mute.
  - **Mission Time & Saving:** Standard gameplay has one mission countdown, running even with light off; positive starting time and single-use bonuses are level data. Pause, hidden tabs, map, and transitions freeze simulation. Retry restores the full manual save or, if absent, the current room-entry full mission snapshot. One persistent local manual save per mission is available in gameplay/pause/map, not results/transitions; validate saves and surface errors without destroying a prior valid save.
  - **Puzzles & Transitions:** Perspective runes need a viewpoint zone, direction tolerance, and simultaneous illumination. Separate respawn/fatal traps; shadow gates react only to handheld light, and closing onto the player is fatal. Victory cinematics are mission-ending, not ordinary room transitions. The intro is automatic only on first launch, skippable and menu-replayable; support reduced motion. See the [gameplay decisions](../docs/gameplay-rules.md) for approved rules and the [puzzle design](../plan/docs/gameplay-and-transitions.md) for open details.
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
