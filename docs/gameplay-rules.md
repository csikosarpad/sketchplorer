# Sketchplorer — Gameplay Decisions and Rules

[Magyar változat](./gameplay-rules.hu.md)

This document defines approved **Sketchplorer** gameplay, not the current prototype's feature set. The detailed [puzzle and visual design](../plan/docs/gameplay-and-transitions.md) follows these decisions and explicitly lists remaining open details. The [development roadmap](./development-roadmap.md) tracks incremental implementation.

---

## 1. Viewport, Camera, and Room Transitions

- **Static Room View:** Each room uses a fixed virtual resolution (`1280×720`) with a static camera (no panning). An entire room layout always fits on screen.
- **Room Transitions:** Passing through an open door transitions the player to the connected room; players may backtrack to previously visited rooms at any time.
- **State Persistence (`RoomState`):** Changes within a room (unlocked doors, collected keys and clues, activated room lights) persist throughout the active mission.
- **Transitions:** Ordinary doors use a short, neutral dark transition, not a victory dance. Cinematic intro camera movement does not change the static gameplay-camera rule.

---

## 2. Discovery and Map System

- **Room Discovery Condition:** A room becomes discovered when the player **enters** it.
- **Overview Map (`Tab`):** Instead of a corner minimap, a single toggleable full-screen overview map assists navigation. `M` controls mute.
- **Map Display Rules:**
  - By default, the map renders **discovered (visited) rooms**.
  - Passages (open or locked doors) leading from discovered rooms toward undiscovered rooms are marked with a **question mark / unknown indicator** so the player can identify unexplored paths.
  - A collected scroll may reveal its assigned unknown room layouts and secret connections. These are marked **known but unvisited**; scroll knowledge neither illuminates rooms nor activates their objects.

---

## 3. Doors, Keys, and Room Switches

- **Key Behavior:**
  - Keys are **single-use**: unlocking a matching door consumes the key from the inventory.
  - Unlocked doors **remain open** and never relock, preventing accidental soft-locks.
  - A locked mission exit uses its own matching single-use key. Completing the
    main objective or switching on room lighting does not unlock it. Escape
    requires both the fulfilled objective and an open exit.
- **In-Room Key Rule (Validation Requirement):** If a room contains at least one locked door, at least one key capable of opening a locked door in that room must be obtainable within the same room.
  Every key must reference a door or exit in its own room. Keys for gates in
  other rooms are not supported; that earlier idea is deferred.
- **Room Lighting and Switches:**
  - Light switches are optional per room (allowing intentionally dark rooms).
  - Once turned on, room lighting **remains permanently lit** (unless a specific puzzle mechanic explicitly requires darkness).
  - **Crucial Rule:** Turning on room lighting **does not reveal hidden clues**; hidden clues remain governed by active handheld light.

---

## 4. Flashlight, Torch, and Hidden Clues

- **Handheld Lights:** The flashlight is a 240 px cone; the torch is a 140 px-radius radial light. Both can reveal clues; the immediate aura and room lighting cannot.
- **Occlusion:** Walls, closed doors, and every solid collision obstacle block light. Rendering and logical illumination checks share this rule.
- **Environment Memory:** Unilluminated environment is black; previously illuminated ordinary environment remains dimly visible, including after room transitions. Hidden symbols/items are not retained, and this memory is separate from entry-based map discovery.
- **Time, Not Energy:** Standard gameplay has a mandatory mission countdown (section 7); switching handheld light off does not stop it.
- **Hidden Clues ("Invisible Ink") and Items:**
  - Two-step interaction: secret symbols, trap warnings, and map fragments are visible and interactable in active, unoccluded **handheld light**.
  - Once illuminated, the player can collect or activate them by walking up to or clicking on them.
  - After light moves away, a **2-second visual-only afterglow** may remain. It does not allow collection/activation or satisfy a puzzle's illumination condition.

---

## 5. Mission Objectives and Completion Conditions

A level run can conclude with two distinct outcomes:

- **Partial Completion (Escape):** The player fulfills the mandatory main objective (e.g., finding the master key) and reaches the exit.
- **Full Completion (100% Exploration):** The player fulfills the mandatory main objective, reaches the exit **and** collects all optional treasures, secret clues, or map fragments hidden in the level.
- **Success Sequence:** Victory dance and portal transition occur only at mission completion, followed by the result screen.
- **Intro:** Automatic only on first game launch, always skippable and replayable from the menu. Loading and retrying do not trigger it. A reduced-motion presentation is required.

---

## 6. Custom Sketches and Collision Rules (Sketch Studio)

- **Uniform Physical Hitbox:** Regardless of the pixel shape of a player-drawn or uploaded character, collision detection uses a **fixed-radius circle** (`r = 9 px` in virtual coordinates).
- **Visual Scaling:** Uploaded drawings automatically scale to fit this bounding size so visual style never alters movement speed or passage clearance.
- **Animation:** Scaling and rotation affect a separate visual object, never the physical hitbox.
- **Level Sharing:** Custom levels are stored locally (`localStorage`) and can be shared via standard **JSON export/import**.

---

## 7. Mission Clock, Traps, Saving, and Retry

**Implemented slice:** the first mission starts at 60 seconds and has one
+15-second bonus at `(500, 500)` in its first room. Pause and hidden tabs freeze
the simulation; Continue and Retry restore paused. Manual saves and room-entry
checkpoints restore all currently implemented multi-room state. At ≤15 seconds,
the HUD pulses red and the flashlight flickers subtly (disabled for reduced motion).
Key pickup marks a closed gate as unlockable; approach still opens it.
The overview shows visited floorplans, gates and lighting; it pauses simulation,
supports saving and preserves previous pause when closed.
Scroll-based discovery, traps, animated transitions, environment memory and puzzles below remain
planned; their future state must extend the versioned snapshot when implemented.

- **Shared Clock:** One mandatory countdown for the entire multi-room mission; its positive starting time is validated level data. 90 seconds is not a universal default.
- **Time Bonuses:** Positive durations defined in level data; each object is collectible once within the current mission state. +15 seconds is only an example.
- **Pause:** Pause menu, hidden browser tab, overview map, and scene transitions freeze the entire simulation, including the clock and afterglow.
- **Failure:** Timeout and fatal traps end the attempt with a localized reason-specific message.
- **Respawn Trap:** Returns the player to the current room's entry point without rolling back acquired state or replenishing time.
- **Manual Save:** One persistent local save per mission, available during gameplay, pause, and map viewing; unavailable during success, failure, or transitions. Resume is available from the menu after closing the browser.
- **Full Snapshot:** Current room, position, time, inventory, handheld light type/enabled state/direction, and all rooms' doors, switches, clues, puzzles and timers, discovery, environment memory, and collected bonuses are saved/restored together.
- **Automatic Checkpoint:** A full mission snapshot is taken after each room entry, before gameplay resumes there, including the first room.
- **Retry:** Restores the manual save if present; otherwise the current room's entry snapshot. Restoration is mission-wide, not room-only.
- **Save Safety:** Versioned, validated data; invalid/incompatible data and saving errors require explicit localized feedback. A failed save must not overwrite the previous valid save.

## 8. Approved Puzzle Conditions

- **Perspective Runes:** A level-defined viewpoint zone, target direction/angular tolerance, and simultaneous active illumination of every group member are required; illumination alone is insufficient.
- **Shadow Gate:** Only active handheld light closes it, not aura/room lighting. Closing onto the player is a fatal trap, requiring an understandable advance warning.
- **Heat Interaction:** Nearby interaction in active, unoccluded torchlight instantly and permanently removes a wax seal/web.
- **Scroll-Based Secret Passage:** The scroll provides map knowledge; revealing the passage still requires active handheld light.

## 9. Summary of Design Decisions

| Topic | Approved Decision |
| :--- | :--- |
| **1. Room Discovery** | Discovered upon entering the room. |
| **2. Map Display** | Overview map (`Tab`); scrolls may reveal unknown layouts without marking them visited. |
| **3. Completion Conditions** | Main objective + exit = partial; those + all optional treasures/clues = full completion. |
| **4. Keys & Doors** | 1 key = 1 door (consumed); unlocked doors remain open. |
| **5. Room Switches** | Optional per room; stays on once activated; does not reveal hidden clues. |
| **6. Room View** | Static view per room (`1280×720`) with door transitions. |
| **7. Mission Clock** | Mandatory, shared, runs with light off; starting time and bonuses are level data. |
| **8. Hidden Clues** | Interactive in handheld light; 2 s visual-only afterglow; solid obstacles occlude. |
| **9. Custom Levels** | Local storage + JSON file export/import. |
| **10. Custom Sketch Hitbox** | Fixed-radius circle (`r = 9 px`), independent of drawing shape. |
| **11. Saving and Retry** | Full mission snapshot; manual save or, if absent, current room-entry checkpoint. |
| **12. Traps** | Separate respawn/fatal types; a shadow gate closing onto the player is fatal. |
