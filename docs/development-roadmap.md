# Sketchplorer Development Roadmap

## Current Baseline

- Runnable Vite + React + TypeScript project.
- Phaser 4 canvas at a fixed 1280×720 virtual resolution.
- One dark `ExploreScene` with a mouse-controlled cone light.
- Basic Zustand persistence.
- Pause, resume, and room restart controls in three languages.
- Working strict TypeScript, Vitest, Vite build, and Playwright smoke test.
- A keyboard-, mouse-, and touch-controlled player, room-boundary and interior
  obstacle collisions, and a basic pause HUD; no level loading, puzzles, audio,
  or finished hand-drawn content yet.
- The test room is a maze of thin partition walls; the player has a 9 px
  collision radius and 140 px/s movement speed, with a 240 px flashlight range.

## Planned Gameplay

The player starts in a dark or dimly lit place with a flashlight or torch.
Levels consist of connected rooms and halls, each with one or more doors. The
player explores them, finds keys and switches, completes objectives, and ends
the mission with a full or partial result.

- **Doors and keys:** some doors require a key. If a room has locked doors, it
  must contain at least one key that opens one of that room's locked doors.
  Not every door's key must be in the same room.
- **Room transitions:** the player can enter the next room through an opened
  connection and return to earlier rooms. Changes already made are preserved
  across transitions.
- **Room lighting:** an optional switch can turn on lasting room lighting.
  Hidden clues remain subject to the active-cone interaction rule;
  room lighting does not automatically replace it.
- **Map:** the internal representation records every room and connection,
  discovery status, and whether doors are open or closed. The toggleable
  overview shows rooms discovered by entering them and marks passages toward
  unknown rooms. There is no separate minimap.
- **Mission:** completing the main objective and reaching the exit yields a
  partial result; collecting all optional treasures, clues, and map fragments
  enables a full result.

The detailed approved decisions are in the [gameplay rules](./gameplay-rules.md).

A short introductory sequence is planned for later; its content and
implementation are undecided.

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
  WebGL unavailability now has a localized message; other startup and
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
  mission progress still needs to be designed.

**Done when:** the player stops at or avoids obstacles according to the selected
mode, cannot pass through walls, and the flashlight follows.

### Milestone 2 — First Multi-Room Mission

**Goal:** Explore a short multi-room level in both directions and finish its
mission.

- [ ] Build at least two connected rooms with walls, obstacles, and doors.
- [ ] Find a key and unlock its matching door under the rule above.
- [ ] Travel through the door and back, preserving door, key, and room state.
- [ ] Add a discoverable switch and lighting to an explored room.
- [ ] Add simple mission objectives and full or partial completion using
  approved conditions.
- [ ] Add an imperative `GameHud` with relevant objectives and status.
- [ ] Add a result screen, replay, and return-to-menu actions.
- [ ] Add E2E tests for key → door → next room → return and for both full and
  partial completion.

**Done when:** both rooms can be traversed in either direction, their states
remain correct on return, and both mission results are tested.

### Milestone 3 — Validated Level Data

**Goal:** Decouple gameplay from the first hand-authored level.

- [ ] Add a shared Zod level schema.
- [ ] Add `public/levels/`.
- [ ] Represent rooms, connected doors, keys, switches, walls, player spawn,
  and mission objectives in JSON.
- [ ] Validate connections, key–door references, and the in-room key rule;
  report invalid or missing references.
- [ ] Add `BootScene` and asynchronous level loading.
- [ ] Handle invalid levels explicitly with localized errors.
- [ ] Test valid and invalid level schemas.
- [ ] Move the first level from code into JSON.

**Done when:** all first-level content comes from JSON and invalid data never
enters gameplay through silent defaults or an uncaught crash.

### Milestone 4 — Lighting and Maps

**Goal:** Keep exploration, room lighting, and map state consistent.

- [ ] Add a shared level-wide state model for rooms, doors, discovery, and
  switched lighting.
- [ ] Display the full map according to approved discovery rules.
- [ ] Mark passages leading toward unknown adjacent rooms.
- [ ] Test undiscovered and discovered rooms and changes to known door states.
- [ ] Restrict hidden clue visibility and interaction to the active light cone.
- [ ] Display rooms as discovered on the map when entered.
- [ ] Consider flashlight energy, drain, and recharging only for a later
  optional mode with approved detailed rules; standard gameplay has no drain.

**Done when:** map and room states remain consistent during exploration and
return visits, and hidden clues are not interactive outside the cone.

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

- [ ] Add two connected rooms, a keyed door, and two-way transitions.
- [ ] Add a room switch, lighting, and preserved room state.
- [ ] Add mission objectives and full and partial results using approved rules.
- [ ] Add a simple imperative HUD.
- [ ] Add result UI and E2E tests for traversal and completion.

### Sprint C — Data-Driven Level

- [ ] Add the Zod schema.
- [ ] Move the first multi-room level into JSON and validate the key rule.
- [ ] Add `BootScene` and validation errors.
- [ ] Add loading, connection, and key–door tests.

## Design Decisions

The core decisions are documented in the [gameplay rules](./gameplay-rules.md).
Individual level content and the details of any later optional energy drain
still need design work.

## Immediate Next Step

Continue incrementally with **Sprint B**: two-way room connections, persistent
room state, and the approved key and door rules, with focused tests.
