# Sketchplorer

**Sketchplorer** is a 2D top-down exploration and escape-room puzzle game where hand-drawn characters and custom maps come to life in a dark, uncharted world. Armed only with a flashlight or torch, players explore pitch-black environments step-by-step, uncovering hidden ink clues, fragments of the map, and the path to the exit.

Built with **Vite**, **React 19**, **TypeScript**, and **Phaser 4**, featuring **Zustand** for local progression and **Howler.js** for decoupled audio.

---

## Planned Features

The current build is an early prototype. The features below are development
goals, not yet available in the game. Its current state and priorities are
tracked in the [development roadmap](./docs/development-roadmap.md).

- **Bring Your Sketch to Life (Sketch Studio):** Draw your explorer directly in the browser or upload a photo of a paper drawing. Client-side image processing removes the paper background, trims the sprite, and turns it into a playable character.
- **Starter Pack Included:** Ships with built-in hand-drawn characters and handcrafted escape-room levels so anyone can play immediately without drawing first.
- **Flashlight & Invisible Ink Mechanics:**
  - Real-time 2D dynamic lighting (`Phaser 4 Lighting`).
  - Both handheld lights reveal secret runes, trap warnings, and map fragments;
    a 2-second afterglow is visual only. Solid collision obstacles block light.
  - Previously illuminated ordinary environment remains dimly visible.
  - An overview map (`Tab`) shows visited rooms and unknown exits; scrolls can
    reveal additional layouts marked known but unvisited. `M` controls mute.
- **Timed Missions & Saving:** One shared mission countdown, single-use time
  bonuses, and persistent full manual saves. Retry restores the manual save or
  the current room-entry snapshot; pause, map, and transitions freeze simulation.
- **Puzzle & Cinematic Design:** Perspective runes, respawn/fatal traps, shadow
  gates, and torch heat interactions. A skippable first-launch intro and
  mission-ending cinematics support reduced motion. See the
  [detailed design](./plan/docs/gameplay-and-transitions.md) for remaining open details.
- **Custom Map Maker:** Build, validate, and export/import your own escape-room levels as JSON.
- **Multilingual:** Full **Hungarian (`hu-HU`)**, **English (`en-US`)**, and **German (`de-DE`)** support with instant runtime switching.

---

## Tech Stack & Project Structure

- **UI, Sketch Studio & Map Editor:** React 19, TypeScript (strict), Native CSS Nesting
- **Game Engine:** Phaser 4 (WebGL renderer, 2D Lighting, Arcade Physics, Dynamic Textures)
- **State & Persistence:** Zustand + `localStorage`
- **Audio:** Howler.js
- **Validation & Testing:** Zod, Vitest, Playwright

The following is the target structure; not all directories and files exist yet.

```text
sketchplorer/
├── .github/
│   ├── copilot-instructions.md       # AI coding rules, MCP & skill guidelines
│   └── copilot-instructions.hu.md
├── docs/                             # Architecture, design & roadmap docs
├── plan/                             # Raw concept art & starter asset generation
├── public/
│   └── levels/                       # Built-in validated JSON levels
├── src/
│   ├── assets/                       # Runtime starter sprites, audio & licenses
│   ├── audio/                        # Decoupled Howler.js sound manager
│   ├── components/                   # React UI: Menu, Sketch Studio, Map Editor
│   ├── game/                         # Pure TypeScript Phaser 4 engine layer
│   │   ├── entities/                 # Explorer, LightCone, HiddenClue, ExitPortal
│   │   ├── scenes/                   # BootScene, ExploreScene
│   │   ├── systems/                  # FogOfWarSystem, SketchProcessor
│   │   ├── GameHud.ts                # Imperative HTML/SVG HUD
│   │   └── hud.css                   # Native nested CSS for HUD
│   ├── locales/                      # hu.ts, en.ts, de.ts typed dictionaries
│   ├── store/                        # Zustand persistent store
│   └── types/                        # Shared TypeScript interfaces & Zod schemas
└── package.json
```

---

## Development Setup (VS Code + Copilot Pro+)

### Prerequisites

- **Node.js** 22+ & **pnpm** 10+
- **`uv`** (for Python asset scripts and the `nano-banana-pro-openrouter` image generation skill)
- **VS Code** with **GitHub Copilot Pro+** and the **`phaser-docs` MCP server** configured.

The project's `.mcp.json` configures `phaser-docs` using the official Phaser
documentation MCP endpoint. Use the API version matching the installed Phaser
release and verify that the server appears in the active Copilot session.

### 1. Bootstrap the Repository

```bash
pnpm install
```

After changing `packageManager` in `package.json`, run
`pnpm install --lockfile-only` and commit the updated `pnpm-lock.yaml`.
CI uses `pnpm install --frozen-lockfile` and requires the package-manager
metadata to be synchronized too.

### 2. Run Locally

```bash
pnpm dev
```

The starter validates [`public/levels/test-room.json`](./public/levels/test-room.json),
then `BootScene` loads artwork and starts `ExploreScene`, a dark 1280×720 maze-like test room. The
explorer has a 9 px collision radius and moves at 140 px/s; the flashlight's
range is 240 px. Move the explorer with
WASD or the arrow keys, or select a destination with a left mouse click or
touch. Pointer movement follows a straight line and stops at the first wall,
obstacle, or room boundary by default. Set `pointerMovement` in
[`public/game-config.json`](./public/game-config.json) to `pathfinding` to
automatically avoid obstacles, or `stop-at-obstacle` for direct movement.
Reload the page after changing the file. The deployed file can be edited in the
site's public root without rebuilding; missing or invalid configuration prevents
the game from starting and shows an error. A movement key cancels the destination,
and pausing preserves it. Aim the flashlight with the mouse or touch. Arcade Physics
keeps the explorer within the room and prevents walking through the interior
obstacles. The scene owns all per-frame
rendering and input; React only owns the Phaser lifecycle, while the persistent
Zustand store owns the flashlight preference.
Use the in-game Pause/Resume and Restart buttons to control the scene. Restart
returns the explorer to the starting position without changing the saved
flashlight preference. The buttons use the browser's preferred supported
language (Hungarian, English or German).
The typed game bridge synchronizes that preference into the scene without a
direct dependency on the store. Game-to-store events are still planned.
If WebGL is unavailable, the game displays an error in Hungarian, German or
English according to browser language preferences. Missing/invalid configuration,
level data, and artwork also show explicit localized errors. Other scene errors
and an in-game language selector are not yet handled.

Both the test room and mission load through the shared
[`loadValidatedJson`](./src/game/loadValidatedJson.ts) helper, with cancellation
and `cache: 'no-store'`. Invalid data never creates a Phaser game; no built-in
fallback substitutes for a failed request. The test room JSON owns its spawn,
rectangles, and circles, with strict bounds and unobstructed-spawn validation.
The shared [`geometry schemas`](./src/types/roomGeometry.ts) and
[`mission schema`](./src/types/mission.ts) are available to a future editor.
The virtual viewport and rendering styles remain code-owned. Deploy the whole
`levels/` directory alongside `index.html`, `assets/`, and `game-config.json`.
Reload after editing a deployed level file. Mission gameplay content is unchanged;
the Milestone 4/A section below describes migration for the new map metadata.

**First mission slice:** choose **Start mission** to load the validated
[`public/levels/first-mission.json`](./public/levels/first-mission.json).
The drawn keys are ordinary keys; approach one to collect it, then approach
the gate to consume its matching key and enter the next room. The opened
connection stays open in both directions, and collected keys do not respawn.
Every key references a door or exit in its own room; cross-room keys are not
supported.
The lever switches turn on lasting room lighting when approached.
The scroll is a required relic; the potion is optional treasure, with a chest
available as an alternative appearance. In the second room, collect the scroll,
then use the exit gate. The second room's key unlocks that gate when approached,
consuming the key once. Neither the scroll nor room lighting opens it; the
mission ends only with the required scroll and an open exit gate.
Escaping without all treasure yields partial exploration; collecting it all
yields full exploration. The exit cannot finish the mission before the relic
is collected. These are ordinary objects, not invisible-ink clues.
The HUD shows current/visited rooms, keys, opened connections, objectives,
treasure counts, and room lighting. Expand **Mission help** for the legend.
In portrait view, the mission controls sit below the canvas so they do not
intercept movement clicks; long help content can be scrolled.
Both pointer-movement modes work here too. **Back to test room** discards this
temporary mission and returns to the original maze; a later start begins fresh.
The result screen freezes gameplay and supports **Play again**, starting a
fresh mission, or returning to the test room. Result messages update with
HU/EN/DE language changes without restarting the result.

**Starter artwork:** the player and mission objects use the transparent
[`starter-art.png`](./src/assets/sprites/starter-art.png) atlas, prepared from
`plan/graphics/dungeon-tileset-02.jpg`, `light-switch.jpg`, and
`explorer-starter.jpg`. The switch has separate off/on frames without its wall;
the static explorer has no painted light beam. Gates use separate open/closed
frames; interior and boundary walls use repeating stone artwork. The floor
remains prototype graphics. These ordinary scrolls do not yet reveal the map.

Each key, switch and item accepts an optional `appearance` in the mission JSON:

```json
"appearance": { "sprite": "chest", "tint": "#aaddff", "litTint": "#ffffff" }
```

Supported sprites are `key`, `scroll`, `potion`, `chest`, `light-switch`, and
`explorer`, `gate`, and `wall`. `tint` multiplies the original colors; `litTint` overrides it when
that room's lighting is on. Without either, the original artwork is used.
Objects also respond to the flashlight's color/brightness and room lighting.
The mission's optional `explorerAppearance` configures the player; it remains
visible with the flashlight off. Changing artwork never changes collision
radius, pickup distance, movement, item identity or completion rules. The
current mission still has exactly one optional treasure.
Room `wallAppearance` configures boundary/interior walls; an individual wall's
`appearance` overrides it. Doors and the exit also accept `appearance`.
Gate frames follow the actual unlocked state, independently of lighting.
The exit has its own unique `id` and `locked` flag; a key's `doorId` can reference
that room's exit as well as a room connection.

Regenerate the atlas with `python scripts/prepare_starter_art.py` after installing
`python -m pip install -r scripts/requirements.txt`. Run its focused checks with
`python -m unittest discover -s scripts`. Retain the original JPGs. Atlas changes
need a new frontend build; selecting frames/colors in the public mission JSON
does not.
Hidden-clue lighting, the overview map, traps, and cinematic transitions are
not implemented in this slice. The mission hides the test-room Restart button.
Missing or invalid mission data displays a localized error, not a fallback room.

### Mission Time and Saves

The imperative HUD follows the sketch-style reference
[`room-map-torch-game-03.jpg`](./plan/graphics/room-map-torch-game-03.jpg):
room and SVG key/relic/treasure counters at the top left, a read-only flashlight
indicator and mission clock alongside them, and Save/Pause controls at the top
right. Movement hints and feedback sit at the bottom. Thin, subdued frames
replace opaque status panels; mobile layouts wrap without intercepting movement.
Full visited-room/open-door/lighting summaries remain available to screen readers.
There is no torch switch, fuel gauge or unimplemented shortcut.
The detailed mission instructions are under **Mission help**.

The validated mission has `startingTimeMs: 60000`. Its first room contains one
blue potion time bonus at `(500, 500)`, worth `bonusMs: 15000`; each room declares
its `timeBonuses` array, including empty arrays. Bonuses are collected once per
mission state, including after backtracking. The clock runs with the flashlight
off, freezes with the entire simulation on pause/hidden tabs, and becomes red
and gently pulses at 15 seconds or less, with subtle flashlight flicker.
Reduced-motion preferences disable both effects, not the countdown.

**Save mission** works during gameplay, pause and map viewing. **Continue saved mission**
is available from the test-room controls after reloading. Timeout offers
**Retry**, preferring the manual save over the in-memory checkpoint taken on
each room entry (including the first). Both restore **paused**; use **Resume**
to start the clock. New/replayed missions start fresh without deleting a save.

One versioned save per mission is stored at `sketchplorer-mission:<mission-id>`
in browser `localStorage`. Snapshots restore all currently implemented rooms:
visited/lit rooms, keys and inventory, open gates, items, claimed bonus IDs,
player position, remaining/elapsed time, flashlight enabled state, aim and
flicker phase. The current map derives its state from these same visited rooms,
gates and lighting; map visibility is temporary UI state, not saved.
Future memory, scroll discovery, trap and puzzle state are not simulated by
empty placeholder fields. Saves must match the complete validated level data;
gameplay edits make existing saves incompatible. Missing, malformed, incompatible
or unwritable saves receive localized feedback; invalid loads are not silently
treated as absent, and failed writes preserve the previous save.

Picking up a matching key marks the still-closed gate with a subdued green
frame and HUD hint. Actual opening, artwork change and key consumption still
happen together on approach; the scroll cannot unlock the exit.

### Mission map — Milestone 4/A

Open **Map (Tab)** with the mission HUD button or press `Tab` while the canvas
has keyboard focus. The read-only SVG overview draws visited rooms' floorplans,
walls, gates and exit, highlights the current room, and retains room lighting.
`?` marks passages to unknown neighbors without revealing their floorplans or
objects. `X`, `+` and `/` distinguish locked, unlockable and open gates; picking
up a key does not prematurely mark a gate open.

Map viewing freezes movement, time and flashlight simulation. **Close map (Esc)**
or `Esc` closes it; `Tab`/`Shift+Tab` cycle through the map's Save/Close controls.
Closing restores the previous focus and does not clear manual or hidden-tab
pause. Saving on the map has its own localized success/error feedback.
Continue/Retry still restore paused, with the overview reflecting restored state.

Every mission room requires a unique integer `mapPosition` (`x`/`y`, -100 to 100)
in [`first-mission.json`](./public/levels/first-mission.json); entry is `(0, 0)`
and hall `(1, 0)`. These grid coordinates affect only overview placement.
The approved 60-second duration, +15-second bonus and gameplay geometry are unchanged.
Update deployed level JSON with these fields; missing/invalid positions fail
validation rather than falling back to an inferred layout.

Pre-map version-1 saves migrate explicitly only when their definition signature
exactly matches the current definition with `mapPosition` removed. Full snapshot
validation still runs. Migration is in memory; only an explicit save writes the
updated signature, preserving the old save if writing fails. Current snapshots
remain version 1 because this slice adds no persistent state fields.
Scroll-revealed unknown layouts, occlusion, environment memory and torch remain
later Milestone 4 work.

See the prioritized implementation plan in
[the development roadmap](./docs/development-roadmap.md).
The approved gameplay decisions are in [the gameplay rules](./docs/gameplay-rules.md).

### 3. Verify Everything (`pnpm verify`)

Runs strict TypeScript checks, unit tests, production build, and Playwright smoke
tests (stops on first failure):

```bash
pnpm exec playwright install chromium
pnpm verify
```

The Chromium installation is needed once per Playwright browser version. On
Linux CI, install its system dependencies with
`pnpm exec playwright install --with-deps chromium`.
Unit tests use jsdom's browser `localStorage`, not Node's file-backed storage;
no `--localstorage-file` option is needed.
The browser tests check WebGL rendering and its unavailable error, the persisted
flashlight setting, and the fixed-aspect canvas at desktop and mobile viewport
sizes. Movement tests read the rendered explorer at native canvas resolution,
accounting for its asymmetric artwork independently of CSS scaling, and
synchronize keyboard release with game frames.
The WebGL smoke test waits for the scene HUD, then samples native canvas pixels
in a render-aligned animation frame rather than polling asynchronous PNG
screenshots. It still requires more than ten sampled colors and no runtime errors.
The GitHub Actions workflow runs the same gate
on pushes, pull requests, or manual dispatch. After a
successful push to `main`, it retains the verified `dist/` as the
`verified-frontend` artifact for seven days. It does not deploy automatically.

### Deploying under a subdirectory

Run `pnpm build` and upload the **contents** of `dist/` to the desired directory
on the web server, including `index.html`, `assets/`, the complete `levels/`
directory, and `game-config.json`.
Open that directory's URL with a trailing slash (for example,
`https://example.com/sketchplorer/`). Vite generates relative asset URLs, and
the game loads its configuration from the same directory. Check that the page,
JavaScript, CSS, configuration, and level JSON all load successfully in the browser's
Network panel. This assumes a static server serving `index.html` for a directory;
future client-side routes would need their own server and base-path setup.

The `@/` import alias points to `src/` in TypeScript, Vite, and Vitest. It affects
source imports, not the public deployment URL.
