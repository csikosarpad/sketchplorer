# Sketchplorer

**Sketchplorer** is a 2D top-down exploration and escape-room puzzle game where hand-drawn characters and custom maps come to life in a dark, uncharted world. Armed only with a flashlight or torch, players explore pitch-black environments step-by-step, uncovering hidden ink clues, fragments of the map, and the path to the exit.

Built with **Vite**, **React 19**, **TypeScript**, and **Phaser 4**, featuring **Zustand** for local progression and **Howler.js** for decoupled audio.

---

## Core Features

- **Bring Your Sketch to Life (Sketch Studio):** Draw your explorer directly in the browser or upload a photo of a paper drawing. Client-side image processing removes the paper background, trims the sprite, and turns it into a playable character.
- **Starter Pack Included:** Ships with built-in hand-drawn characters and handcrafted escape-room levels so anyone can play immediately without drawing first.
- **Flashlight & Invisible Ink Mechanics:**
  - Real-time 2D dynamic lighting (`Phaser 4 Lighting`).
  - Secret runes, trap warnings, and map fragments appear only when illuminated by your light cone.
  - Progressive fog-of-war minimap that fills in as you explore.
- **Custom Map Maker:** Build, validate, and export/import your own escape-room levels as JSON.
- **Multilingual:** Full **Hungarian (`hu-HU`)**, **English (`en-US`)**, and **German (`de-DE`)** support with instant runtime switching.

---

## Tech Stack & Project Structure

- **UI, Sketch Studio & Map Editor:** React 19, TypeScript (strict), Native CSS Nesting
- **Game Engine:** Phaser 4 (WebGL renderer, 2D Lighting, Arcade Physics, Dynamic Textures)
- **State & Persistence:** Zustand + `localStorage`
- **Audio:** Howler.js
- **Validation & Testing:** Zod, Vitest, Playwright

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

### 1. Bootstrap the Repository

```bash
pnpm install
```

### 2. Run Locally

```bash
pnpm dev
```

The starter opens `ExploreScene`, a dark 1280×720 room with a mouse-controlled
Phaser 4 cone light. The scene owns all per-frame rendering and input; React only
owns the Phaser lifecycle, while the persistent Zustand store owns explicit game
preferences.

### 3. Verify Everything (`pnpm verify`)

Runs strict TypeScript checks, unit/schema tests, production build, and Playwright smoke tests (stops on first failure):

```bash
pnpm verify
```
