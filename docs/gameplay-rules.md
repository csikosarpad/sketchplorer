# Sketchplorer — Gameplay Decisions and Rules

[Magyar változat](./gameplay-rules.hu.md)

This document defines the core gameplay rules for **Sketchplorer** and resolves the open design questions from the initial planning phase. Implementations for Milestones 2 and 3 (multi-room quests and JSON level schemas) must strictly follow these approved rules.

---

## 1. Viewport, Camera, and Room Transitions

- **Static Room View:** Each room uses a fixed virtual resolution (`1280×720`) with a static camera (no panning). An entire room layout always fits on screen.
- **Room Transitions:** Passing through an open door transitions the player to the connected room; players may backtrack to previously visited rooms at any time.
- **State Persistence (`RoomState`):** Changes within a room (unlocked doors, collected keys and clues, activated room lights) persist throughout the active mission.

---

## 2. Discovery and Map System

- **Room Discovery Condition:** A room becomes discovered when the player **enters** it.
- **Overview Map (`M` or `Tab`):** Instead of a corner minimap, a single toggleable full-screen overview map assists navigation.
- **Map Display Rules:**
  - The map renders only **discovered (visited) rooms**.
  - Passages (open or locked doors) leading from discovered rooms toward undiscovered rooms are marked with a **question mark / unknown indicator** so the player can identify unexplored paths.

---

## 3. Doors, Keys, and Room Switches

- **Key Behavior:**
  - Keys are **single-use**: unlocking a matching door consumes the key from the inventory.
  - Unlocked doors **remain open** and never relock, preventing accidental soft-locks.
- **In-Room Key Rule (Validation Requirement):** If a room contains at least one locked door, at least one key capable of opening a locked door in that room must be obtainable within the same room.
- **Room Lighting and Switches:**
  - Light switches are optional per room (allowing intentionally dark rooms).
  - Once turned on, room lighting **remains permanently lit** (unless a specific puzzle mechanic explicitly requires darkness).
  - **Crucial Rule:** Turning on room lighting **does not reveal hidden clues**; hidden clues remain governed strictly by the active flashlight/torch cone.

---

## 4. Flashlight, Torch, and Hidden Clues

- **Light Energy:** In standard gameplay (Milestones 2–3), the flashlight/torch **does not drain** (infinite duration) so exploration and puzzle-solving remain frustration-free. Battery/fuel drain may be introduced later as an optional mode or higher difficulty setting.
- **Hidden Clues ("Invisible Ink") and Items:**
  - Two-step interaction: secret symbols, trap warnings, and map fragments become visible and interactable **only** when intersected by the player's active **light cone**.
  - Once illuminated, the player can collect or activate them by walking up to or clicking on them.

---

## 5. Mission Objectives and Completion Conditions

A level run can conclude with two distinct outcomes:

- **Partial Completion (Escape):** The player fulfills the mandatory main objective (e.g., finding the master key) and reaches the exit.
- **Full Completion (100% Exploration):** The player reaches the exit **and** collects all optional treasures, secret clues, or map fragments hidden in the level.

---

## 6. Custom Sketches and Collision Rules (Sketch Studio)

- **Uniform Physical Hitbox:** Regardless of the pixel shape of a player-drawn or uploaded character, collision detection uses a **fixed-radius circle** (`r = 14 px` in virtual coordinates).
- **Visual Scaling:** Uploaded drawings automatically scale to fit this bounding size so visual style never alters movement speed or passage clearance.
- **Level Sharing:** Custom levels are stored locally (`localStorage`) and can be shared via standard **JSON export/import**.

---

## 7. Summary of Design Decisions

| Topic | Approved Decision |
| :--- | :--- |
| **1. Room Discovery** | Discovered upon entering the room. |
| **2. Map Display** | Toggleable overview map only (`M`/`Tab`); shows visited rooms and unknown exit directions. |
| **3. Completion Conditions** | Reaching exit = partial; exit + all optional treasures/clues = full completion. |
| **4. Keys & Doors** | 1 key = 1 door (consumed); unlocked doors remain open. |
| **5. Room Switches** | Optional per room; stays on once activated; does not reveal hidden clues. |
| **6. Room View** | Static view per room (`1280×720`) with door transitions. |
| **7. Light Energy** | Infinite by default (no drain); optional future expansion. |
| **8. Hidden Clues** | Visible and interactable only inside the active light cone. |
| **9. Custom Levels** | Local storage + JSON file export/import. |
| **10. Custom Sketch Hitbox** | Fixed-radius circle (`r = 14 px`), independent of drawing shape. |
