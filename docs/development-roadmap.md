# Sketchplorer Development Roadmap

## Current Baseline

- Runnable Vite + React + TypeScript project.
- Phaser 4 canvas at a fixed 1280×720 virtual resolution.
- One dark `ExploreScene` with a mouse-controlled cone light.
- Basic Zustand persistence.
- Pause, resume, and room restart controls in three languages.
- Working strict TypeScript, Vitest, Vite build, and Playwright smoke test.
- A keyboard- and mouse-controlled player, room-boundary and interior obstacle collisions;
  no touch controls, level loading, puzzles, HUD, audio, or finished hand-drawn
  content yet.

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
- **Room lighting:** a switch can be found in an explored room to turn on its
  lighting. Hidden clues remain subject to the active-cone interaction rule;
  room lighting does not automatically replace it.
- **Map:** the internal representation records every room and connection,
  discovery status, and whether doors are open or closed. What the player sees
  on the full map still needs a decision. A possible minimap would show only
  discovered rooms.
- **Mission:** completion can be full or partial; objectives, exact result
  conditions, and how the mission ends remain design decisions.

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
- [ ] Add WASD, arrow-key, and touch movement.
  Keyboard controls are implemented; touch controls remain.
- [x] Add click-to-move with obstacle avoidance in the current room.
- [x] Use time-step-independent Arcade Physics velocity for movement.
- [x] Add Arcade Physics and room-boundary collisions.
  Both rectangular obstacles and the circular obstacle are also collidable.
- [x] Anchor the flashlight to the player.
- [ ] Rotate the cone toward mouse or touch input.
- [ ] Decide camera-follow versus static-room behavior with a first test room.
- [x] Add pause and restart for the current room.
  Restart preserves the saved flashlight preference; handling loss of future
  mission progress still needs to be designed.

**Done when:** the player can reach every intended point, cannot pass through
walls, and the flashlight follows the player continuously.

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
- [ ] Design an optional minimap showing only discovered rooms.
- [ ] Test undiscovered and discovered rooms and changes to known door states.
- [ ] Restrict hidden clue visibility and interaction to the active light cone.
- [ ] Define fog-of-war and exploration detail.
- [ ] Implement flashlight energy, drain, and recharging only after their rules
  are approved.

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
- [ ] Add pause and restart.
- [ ] Add movement and collision tests.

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

## Design Decisions Required

These should not be accepted as silent defaults:

1. What makes a room discovered: entry, illumination, or another condition?
2. What should the full map reveal about undiscovered rooms and their doors?
   Is a separate minimap needed?
3. Which objectives and end conditions distinguish full from partial mission
   completion?
4. Are keys consumed on use, can they open multiple doors, and can doors be
   locked again?
5. Is a switch mandatory in every room, can it be switched off, and how long
   does its lighting remain active?
6. Should rooms use a static or camera-following view?
7. Does flashlight energy drain, and if so, how is it replenished?
8. Does a clue activate on collection or illumination?
9. Do custom levels start as local-only content, or include import/export?
10. What collision bounds should uploaded drawings receive?

## Immediate Next Step

The recommended implementation is the **first half of Sprint A**:

1. `Explorer` entity.
2. A simple room with walls and space for future door connections.
3. WASD and arrow-key movement.
4. Player-anchored flashlight cone.
5. Movement and collision tests.

This is the smallest step that turns the yellow dot into an actual exploration
game without prematurely introducing a map editor or image processing.
