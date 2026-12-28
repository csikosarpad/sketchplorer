# Sketchplorer Development Roadmap

## Current Baseline

- Runnable Vite + React + TypeScript project.
- Phaser 4 canvas at a fixed 1280×720 virtual resolution.
- One dark `ExploreScene` with a mouse-controlled cone light.
- Basic Zustand persistence.
- Pause, resume, and room restart controls in three languages.
- Sketch-style imperative SVG HUD: top-left room/inventory/light/time, top-right
  Map/Save/Pause, bottom movement hints; read-only flashlight, no torch control.
- Working strict TypeScript, Vitest, Vite build, and Playwright smoke test.
- A keyboard-, mouse-, and touch-controlled player, room-boundary and interior
  obstacle collisions, and a basic pause HUD; puzzles and audio are not
  implemented yet. The floor remains prototype graphics.
- A transparent starter atlas provides the static flashlight explorer, keys,
  scroll, potion/chest and off/on wall-free switches. Validated per-object
  appearance settings support frame selection and base/lit tints independently
  of gameplay; scene lighting changes object color and brightness.
- Drawn open/closed gates and repeating stone walls are implemented. The
  second room's key unlocks the exit; the scroll is a separate completion condition.
- A separately launched, validated JSON two-room traversal prototype supports
  key collection, single-use unlocking, shared open-door state, and backtracking.
  The original maze remains available; this is not a complete mission yet.
- Persistent room-light switches, a required relic and optional treasure,
  an objective-gated exit, partial/full results, and fresh replay are implemented.
  A shared 60-second clock, one +15-second bonus, timeout, full current-state
  snapshots, manual save/Continue and room-entry Retry are implemented.
  Continue/Retry restore paused; reduced motion disables critical visual pulses.
- The test room is a maze of thin partition walls; the player has a 9 px
  collision radius and 140 px/s movement speed, with a 240 px flashlight range.
- 4/A overview map with visited floorplans, unknown-neighbor hints, gate/lighting
  state, saving and simulation pause.
- Not implemented: scroll-based map discovery, traps, animated transitions, environment
  memory, occlusion, torch, and puzzles.

## Planned Gameplay

The player starts in a dark or dimly lit place with a flashlight or torch.
Levels consist of connected rooms and halls, each with one or more doors. The
player explores them, finds keys and switches, completes objectives, and ends
the mission with a full or partial result.

- **Doors and keys:** some doors require a key. If a room has locked doors, it
  must contain at least one key that opens one of that room's locked doors.
  Every key references a door or exit in its own room; the earlier cross-room
  key idea is deferred.
- **Room transitions:** the player can enter the next room through an opened
  connection and return to earlier rooms. Changes already made are preserved
  across transitions.
- **Room lighting:** an optional switch can turn on lasting room lighting.
  Hidden clues remain subject to the active-handheld-light interaction rule;
  room lighting does not automatically replace it.
- **Map:** the internal representation records every room and connection,
  discovery status, and whether doors are open or closed. The toggleable
  overview (`Tab`) shows rooms discovered by entering them and unknown exits.
  Scrolls may reveal further unknown layouts/secret connections, marked known
  but unvisited. There is no separate minimap; `M` controls mute.
- **Mission:** completing the main objective and reaching the exit yields a
  partial result; collecting all optional treasures, clues, and map fragments
  enables a full result.
- **Time and saving:** a shared countdown runs in standard gameplay, including
  with light switched off. Starting time and single-use bonuses are level data.
  Full persistent manual saves are supported; retry falls back to a full
  mission snapshot taken at the current room's entry.
- **Light:** previously illuminated environment remains dimly visible, but
  hidden clues do not. Every solid collision obstacle occludes light; both
  handheld lights reveal clues. The 2 s afterglow is visual only.

The detailed approved decisions are in the [gameplay rules](./gameplay-rules.md).

The [puzzle and visual design](../plan/docs/gameplay-and-transitions.md) details the
6–8 s variable intro and mission transitions. The intro is automatic only on
first game launch, skippable and replayable from the menu. Implementation
belongs to polishing, not before the multi-room core loop.

## Development Principles

1. End each milestone with a short, playable result.
2. Build the core gameplay loop before authoring tools.
3. Keep frame-by-frame Phaser logic strictly under `src/game/`.
4. Store levels as validated JSON rather than embedding them in code.
5. Keep illumination rules in one shared system instead of duplicating them in
   scenes and entities.
6. Add focused tests and aligned HU/EN documentation for behavior changes.
7. Run `pnpm verify` as the quality gate at the end of every milestone.

## Prioritized Roadmap

### Milestone 0 — Stable Foundations

**Goal:** The scaffold supports the next systems without mixing ownership.

- [ ] Create the directories documented in the README as they become needed.
- [x] Add Zod and Howler.js to the declared stack.
- [ ] Add a game-event bridge between Phaser and React/Zustand.
  Store-to-scene flashlight synchronization is implemented and tested;
  scene-to-store events remain to be added.
- [ ] Add localized display of scene-level errors.
  WebGL unavailability and missing/invalid starter artwork have localized messages; other startup and
  scene-specific errors remain to be handled.
- [x] Add a fixed-viewport and Phaser WebGL configuration test.
- [x] Prepare CI to run `pnpm verify` (not yet verified on GitHub).

**Done when:** the current scene still works, the quality gate can run
automatically, and the bridge is covered by a test.

### Milestone 1 — First Explorable Room

**Goal:** Turn the stationary light into a real top-down game.

- [x] Add the `Explorer` player entity.
- [x] Add WASD, arrow-key, and tap-to-move controls.
- [x] Make click-to-move configurable: stop at the first obstacle or
  automatically avoid obstacles; changing modes requires a page reload.
- [x] Use time-step-independent Arcade Physics velocity for movement.
- [x] Add Arcade Physics and room-boundary collisions.
  The interior partition walls and circular obstacle are also collidable.
- [x] Anchor the flashlight to the player.
- [x] Rotate the cone toward mouse or touch input.
- [x] Decide the room view: static, showing the entire room.
- [x] Add pause and restart for the current room.
  Restart preserves the saved flashlight preference; handling loss of future
  mission progress follows the approved restore rules in Milestone 2.

**Done when:** the player stops at or avoids obstacles according to the selected
mode, cannot pass through walls, and the flashlight follows.

### Milestone 2 — First Multi-Room Mission

**Goal:** Explore a short multi-room level in both directions and finish its
mission.

- [x] Build at least two connected rooms with walls, obstacles, and doors.
- [x] Find a key and unlock its matching door under the rule above.
- [x] Travel through the door and back, preserving door, key, and room state.
- [x] Add a discoverable switch and lighting to an explored room.
- [x] Add simple mission objectives and full or partial completion using
  approved conditions.
- [x] Add an imperative `GameHud` with relevant objectives and status.
  Includes room/inventory/door/discovery/objective/treasure/lighting and clock.
- [x] Add a result screen, replay, and return-to-menu actions.
  The current menu destination is the test maze; a full main menu is Milestone 5.
- [x] Add the shared mission countdown, single-use time bonuses, and timeout.
- [ ] Freeze the entire simulation in pause menu, hidden tab, map, and
  transitions.
  Pause, hidden tabs and map viewing are implemented; animated transitions are not.
- [x] Add versioned, validated full mission snapshots, room-entry checkpoints, and one persistent
  manual save per mission with menu resume.
- [x] Allow saving in gameplay/pause, not results; show errors
  explicitly and preserve the previous valid save on failure.
  Map/transition rules will be integrated when those features exist.
- [x] Retry restores the manual save or, if absent, the current room-entry
  snapshot; clock, inventory, and every room roll back together.
- [ ] Add simple neutral room transitions; cinematic success is a later task.
- [x] Add E2E tests for key → door → next room → return and for both full and
  partial completion.
- [x] Add focused clock, bonus, save, and restore tests, especially consumed
  key/open door consistency and resume after closing the browser.

**Done when:** both rooms can be traversed in either direction, their states
remain correct on return, and both mission results, the shared countdown, and
full save/restore are tested.

### Milestone 3 — Validated Level Data

**Goal:** Decouple gameplay from the first hand-authored level.

- [x] Shared Zod schemas for current mechanics: room geometry, test maze, and
  multi-room missions. Later lighting, map, and puzzle mechanics extend the
  schemas in their own milestones rather than adding empty placeholder fields.
- [x] Add `public/levels/`.
- [x] Represent rooms, connected doors, keys, switches, walls, player spawn,
  and mission objectives in JSON.
- [x] Add positive mission duration, positive time bonuses, and unique
  object references.
- [x] Adapt the versioned, validated Milestone 2 save schema to JSON levels,
  including level identity and explicit incompatible-save handling.
- [x] Validate connections, key–door references, and the in-room key rule;
  report invalid or missing references.
- [x] Add `BootScene` and asynchronous level loading.
  The shared loader validates abortable, uncached React lifecycle requests
  before game creation. BootScene loads artwork and starts ExploreScene only
  after successful loading.
- [x] Handle invalid levels explicitly with localized errors.
- [x] Test schemas, loading failures/cancellation, JSON-edited spawn/wall/circle
  behavior, and subdirectory deployment.
- [x] Store the first mission and original test maze in JSON, preserving the
  test room's spawn and obstacles.

**Done when:** all first-level content comes from JSON and invalid data never
enters gameplay through silent defaults or an uncaught crash.

### Milestone 4 — Lighting and Maps

**Goal:** Keep exploration, room lighting, and map state consistent.

- [x] Add a shared level-wide state model for rooms, doors, discovery, and
  switched lighting.
- [x] 4/A: SVG overview of visited floorplans, current room, gates and lighting.
  Open with Tab/mobile button, close with Esc; support saving, focus management
  and preserving previous pause. Scroll discovery remains separate below.
- [x] Mark passages leading toward unknown adjacent rooms.
- [x] Test undiscovered and discovered rooms and changes to known door states.
- [ ] Share occlusion between rendering and logic: walls, closed doors, and
  every solid collision obstacle.
- [ ] Add dim environment memory, separate from hidden clues and map
  discovery; test room transitions and save/restore.
- [ ] Add both handheld lights: 240 px flashlight cone and 140 px radial
  torch; aura/room lighting do not reveal clues.
- [ ] Make hidden clues interactive in active handheld light; 2 s afterglow
  is visual only. Test pausing, occlusion, and light switching.
- [ ] Show scroll-assigned unknown layouts/secret connections, marking known
  but unvisited rooms separately.
- [x] Display rooms as discovered on the map when entered.
- [x] Unique JSON map positions and explicit, fully validated migration of
  pre-map version-1 saves, accepting only the absence of newly added metadata.

**Done when:** map and room states remain consistent during exploration and
return visits, occlusion is shared, and neither afterglow nor room lighting
makes hidden clues interactive without active handheld light.

### Milestone 5 — Responsive UI, Localization, and Audio

**Goal:** Make every core game state available and understandable in three
languages.

- [ ] Add menu, pause, settings, and result screens.
- [ ] Add typed Hungarian, English, and German dictionaries.
- [ ] Switch language during an active game without restarting.
- [ ] Add a Howler.js music and sound-effect manager.
- [ ] Add independent music/effects volume, mute, and hidden-tab pausing.
- [ ] Add controls help for keyboard, mouse, and touch.
- [ ] Add baseline accessibility settings and focus management.
- [ ] Add reduced motion: subdued/static alternatives to shaking, spinning
  portals, and pulsing; later cinematic scenes must follow this setting too.

**Done when:** every visible string and HUD key is localized and audio/pause
state remains correct when the tab is hidden.

### Milestone 6 — Reusable Puzzle Systems

**Goal:** Replace the first level's bespoke flow with reusable escape-room
building blocks.

- [ ] Extend the basic key and switch mechanics with items and state
  conditions.
- [ ] Add map fragments requiring multiple clues.
- [ ] Add environment-controlled doors or locks.
- [ ] Add illuminated trap warnings.
- [ ] Add perspective rune groups with validated viewpoint zone, target
  direction/angular tolerance, and simultaneous illumination of all fragments.
- [ ] Add separate respawn/fatal traps; respawn does not replenish time or
  restore state, while failure follows the full save/restore rule.
- [ ] Add shadow gates closing only under handheld light; closing onto the
  player is fatal, with advance warning and occlusion/collision tests.
- [ ] Add instant, permanent wax seal/web removal by nearby interaction in
  active torchlight.
- [ ] Test save/restore of puzzle states and timers.
- [ ] Keep puzzle logic independently testable.
- [ ] Add at least three short levels with distinct mechanics.
- [ ] Add static level validation for unreachable goals or missing links when
  provable from the schema.

**Done when:** multiple levels can use the same mechanics and scenes contain no
branches based on level-specific IDs.

### Milestone 7 — Sketch Studio

**Goal:** Turn a player's drawing into a safe, client-processed character
sprite.

- [ ] Add a browser drawing canvas.
- [ ] Add paper-photo upload and preview.
- [ ] Remove the white background and trim the image.
- [ ] Add an optional paper outline.
- [ ] Add a flashlight anchor point.
- [ ] Export transparent PNG and integrate it as a Phaser dynamic texture.
- [ ] Limit image dimensions, formats, and memory use.
- [ ] Save, select, and delete drawings through Zustand and `localStorage`.
- [ ] Use a custom drawing in-game and restore the default character.

**Done when:** a drawn or uploaded character receives the same collision,
lighting, and movement behavior as the built-in character while visual pixels
do not alter gameplay statistics.

### Milestone 8 — Map Editor

**Goal:** Let a friendly editor create and consume the same JSON that the game
uses.

- [ ] Edit rooms and their connections, including doors, keys, switches,
  clues, mission objectives, and player spawn.
- [ ] Add object selection and property editing.
- [ ] Use the same Zod schema in runtime and editor.
- [ ] Add import and export.
- [ ] Show localized, object-specific validation messages.
- [ ] Add instant playtesting.
- [ ] Store drafts in `localStorage`.
- [ ] Add an editor → export → import → play E2E test.

**Done when:** an authored level can be exported, imported, and played without
data loss or a separate editor-only schema.

### Milestone 9 — Content, Polish, and Release

**Goal:** Turn the technical vertical slice into a coherent deliverable.

- [ ] Add one complete starter campaign.
- [ ] Add starter characters and license documentation.
- [ ] Define an asset-preparation workflow.
- [ ] Add a variable intro, automatic only on first game launch, skippable
  and replayable from the menu; loading/retry must not trigger it.
- [ ] Add mission-ending victory dance and portal transition, not at every
  ordinary door.
- [ ] Add reduced-motion cinematics and stop audio/tweens/timers on skip and
  exit; use only verified Phaser 4 APIs.
- [ ] Profile real mobile and desktop browsers.
- [ ] Add loading and failure states.
- [ ] Add save versions and incompatible-save handling.
- [ ] Test missing localization keys.
- [ ] Run pre-release `pnpm verify`.
- [ ] Decide and document hosting and deployment.

**Done when:** a clean environment can install, validate, build, and deploy the
project, and the main gameplay path is tested end to end.

## Recommended First Sprints

### Sprint A — Playable Scene

- [ ] Milestone 1: Explorer, movement, and collisions.
- [x] Extract the cone into a `FlashlightSystem`.
- [x] Add pause and restart.
- [x] Add movement unit tests and browser collision tests.

### Sprint B — Complete Loop

- [x] Add two connected rooms, a keyed door, and two-way transitions.
- [x] Add a room switch, lighting, and preserved room state.
- [x] Add mission objectives and full and partial results using approved rules.
- [x] Add a simple imperative HUD.
- [x] Add result UI and E2E tests for traversal and completion.
- [x] Add mission countdown, bonuses, manual save, room-entry snapshots, and
  full restore, with focused pause/save-safety tests.

### Sprint C — Data-Driven Level

- [x] Add the Zod schema.
- [x] Move the first multi-room level into JSON and validate the key rule.
- [x] Add `BootScene` and validation errors.
- [x] Add loading, connection, and key–door tests.
- [x] Validate mission time/bonuses and add a versioned save schema.

## Design Decisions

The core decisions are documented in the [gameplay rules](./gameplay-rules.md).
The detailed [puzzle design](../plan/docs/gameplay-and-transitions.md) lists remaining
tuning and control questions. Specific mission durations, bonuses, and
viewpoint tolerances are level-design data, not implicit universal constants.

## Immediate Next Step

**Sprint C / Milestone 3** is complete for current mechanics: validated JSON
levels, shared abortable loading, BootScene, and explicit errors.
The 4/A overview is implemented; the next main step is **4/B shared light occlusion**. Neutral animated room
transitions remain open in Milestone 2. Torch, hidden clues, puzzles, and
cinematics are not implemented yet.
