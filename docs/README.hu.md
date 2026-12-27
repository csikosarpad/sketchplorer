## Language Convention
- Always respond to the user in Hungarian when prompted in Hungarian, and maintain parallel Hungarian documentation (`*.hu.md`), **but write all source code, identifiers, file names, code comments, and git commit messages strictly in English**.

## Starter Scene

- Install the dependencies with `pnpm install`.
- Start the development server with `pnpm dev`.
- The initial 1280×720 room is implemented by `src/game/scenes/ExploreScene.ts`.
  It uses Phaser 4 cone lighting and follows the mouse direction without any
  React-driven frame updates.
- `src/components/PhaserCanvas.tsx` owns only the Phaser game lifecycle.
- Persistent, event-driven preferences live in `src/store/gameStore.ts`.
- Run the full quality gate with `pnpm verify`.
