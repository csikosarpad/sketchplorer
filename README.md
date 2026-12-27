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

The starter opens `ExploreScene`, a dark 1280×720 maze-like test room. The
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
English according to browser language preferences. Other startup and scene
errors, and an in-game language selector, are not yet handled.

**First mission slice:** choose **Start mission** to load the validated
[`public/levels/first-mission.json`](./public/levels/first-mission.json).
The yellow circles are ordinary keys; approach one to collect it, then approach
the orange door to consume its matching key and enter the next room. The opened
connection stays open in both directions, and collected keys do not respawn.
The green squares are optional light switches: approach one to turn on lasting
room lighting. Violet squares are required relics; gold squares are optional
treasure. In the second room, collect the relic, then reach the cyan exit.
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
Countdown, saving/retry, hidden-clue lighting, and cinematic transitions are
not implemented in this slice. The mission hides
the test-room Restart button rather than introducing a conflicting retry rule.
Missing or invalid mission data displays a localized error, not a fallback room.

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
sizes. Movement tests read the rendered marker at native canvas resolution,
independently of CSS scaling, and synchronize keyboard release with game frames.
The GitHub Actions workflow runs the same gate; its first remote run is
still pending. It runs on pushes, pull requests, or manual dispatch. After a
successful push to `main`, it retains the verified `dist/` as the
`verified-frontend` artifact for seven days. It does not deploy automatically.

### Deploying under a subdirectory

Run `pnpm build` and upload the **contents** of `dist/` to the desired directory
on the web server, including `index.html`, `assets/`, and `game-config.json`.
Open that directory's URL with a trailing slash (for example,
`https://example.com/sketchplorer/`). Vite generates relative asset URLs, and
the game loads its configuration from the same directory. Check that the page,
JavaScript, CSS, and configuration all load successfully in the browser's
Network panel. This assumes a static server serving `index.html` for a directory;
future client-side routes would need their own server and base-path setup.

The `@/` import alias points to `src/` in TypeScript, Vite, and Vitest. It affects
source imports, not the public deployment URL.
