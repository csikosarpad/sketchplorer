import { expect, test, type Page } from '@playwright/test';

import starterAtlas from '../src/assets/sprites/starter-art.json' with { type: 'json' };
import { SPRITE_PROFILES } from '../src/types/spriteAppearance';
import { missionSchema } from '../src/types/mission';
import { missionSnapshotSchema } from '../src/types/missionSnapshot';
import { Mission } from '../src/game/Mission';
import testRoomData from '../public/levels/test-room.json' with { type: 'json' };
import missionData from '../public/levels/first-mission.json' with { type: 'json' };

function collectRuntimeErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  return errors;
}

test('shows a localized error when WebGL is unavailable', async ({ page }) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined });
    Object.defineProperty(navigator, 'languages', {
      configurable: true,
      value: ['hu-HU'],
    });
  });
  await page.goto('/');

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('A WebGL nem érhető el.');
  await expect(alert).toHaveAttribute('lang', 'hu');
  await expect(page.locator('canvas')).toHaveCount(0);

  for (const [language, expected, lang] of [
    ['de-DE', 'WebGL ist nicht verfügbar.', 'de'],
    ['en-US', 'WebGL is unavailable.', 'en'],
    ['fr-FR', 'WebGL is unavailable.', 'en'],
  ]) {
    await page.evaluate((value) => {
      Object.defineProperty(navigator, 'languages', {
        configurable: true,
        value: [value],
      });
      window.dispatchEvent(new Event('languagechange'));
    }, language);
    await expect(alert).toContainText(expected);
    await expect(alert).toHaveAttribute('lang', lang);
  }

  expect(runtimeErrors).toEqual([]);
});

test('reports missing or invalid game configuration without starting the game', async ({ page }) => {
  let validResponse = false;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: ['hu-HU'] });
  });
  await page.route('**/game-config.json', async (route) => {
    if (validResponse) {
      await route.fulfill({ json: { pointerMovement: 'invalid' } });
    } else {
      await route.fulfill({ status: 404 });
    }
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a játék beállításait.');
  await expect(page.locator('canvas')).toHaveCount(0);

  validResponse = true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a játék beállításait.');
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('reports missing or invalid test-room data without starting the game', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: ['hu-HU'] });
  });
  for (const invalid of [false, true]) {
    await page.route('**/levels/test-room.json', (route) => route.fulfill(invalid
      ? { json: { ...testRoomData, spawn: { x: 0, y: 0 } } }
      : { status: 404 }));
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a tesztszobát.');
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.unroute('**/levels/test-room.json');
  }
  for (const [language, expected] of [
    ['de-DE', 'Der Testraum konnte nicht geladen werden.'],
    ['en-US', 'Unable to load the test room.'],
  ]) {
    await page.evaluate((value) => {
      Object.defineProperty(navigator, 'languages', { configurable: true, value: [value] });
      window.dispatchEvent(new Event('languagechange'));
    }, language);
    await expect(page.getByRole('alert')).toContainText(expected);
  }
});

test('uses JSON test-room spawn, walls and circular obstacles', async ({ page }) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.route('**/levels/test-room.json', (route) => route.fulfill({
    json: {
      ...testRoomData,
      spawn: { x: 900, y: 360 },
      rectangles: [{ x: 950, y: 49, width: 18, height: 622 }],
      circles: [{ x: 840, y: 360, radius: 26 }],
    },
  }));
  await page.goto('/');
  await expect(page.locator('.game-hud')).toHaveCount(1);
  await expect.poll(async () => Math.abs(((await explorerPosition(page))?.x ?? 0) * 1280 - 900))
    .toBeLessThan(2);
  await page.keyboard.down('d');
  await expect.poll(async () => Math.abs(((await explorerPosition(page))?.x ?? 0) * 1280 - 941), {
    timeout: 15000,
  }).toBeLessThan(2);
  await page.keyboard.up('d');
  await page.keyboard.down('a');
  await expect.poll(async () => Math.abs(((await explorerPosition(page))?.x ?? 0) * 1280 - 875), {
    timeout: 15000,
  }).toBeLessThan(2);
  await page.keyboard.up('a');
  expect(runtimeErrors).toEqual([]);
});

async function roomBrightness(
  page: Page,
  region: { x: number; y: number; width: number; height: number },
): Promise<number> {
  return page.evaluate((region) => new Promise<number>((resolve, reject) => {
    requestAnimationFrame(() => {
      const source = document.querySelector('canvas');
      if (!source) {
        reject(new Error('Unable to locate the game canvas'));
        return;
      }
      const canvas = new OffscreenCanvas(source.width, source.height);
      const context = canvas.getContext('2d', { willReadFrequently: true });

      if (!context) {
        reject(new Error('Unable to inspect the canvas'));
        return;
      }

      context.drawImage(source, 0, 0);
      const x = Math.floor(source.width * region.x);
      const y = Math.floor(source.height * region.y);
      const width = Math.max(1, Math.floor(source.width * region.width));
      const height = Math.max(1, Math.floor(source.height * region.height));
      const { data } = context.getImageData(x, y, width, height);
      let brightness = 0;

      for (let i = 0; i < data.length; i += 4) {
        brightness += data[i] + data[i + 1] + data[i + 2];
      }

      resolve(brightness / (width * height * 3));
    });
  }), region);
}

const explorerOffsets = new WeakMap<Page, { x: number; y: number }>();

test('reports missing or invalid artwork instead of rendering placeholders', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: ['hu-HU'] });
  });
  for (const invalidImage of [false, true]) {
    await page.route('**/starter-art.png', (route) => route.fulfill(invalidImage
      ? { status: 200, contentType: 'image/png', body: 'not an image' }
      : { status: 404 }));
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('Nem sikerült betölteni a játék képeit.');
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.unroute('**/starter-art.png');
  }
});

async function explorerPosition(page: Page): Promise<{ x: number; y: number } | null> {
  let offset = explorerOffsets.get(page);
  if (!offset) {
    offset = await page.evaluate(async ({ frame, profile }) => {
      const image = new Image();
      image.src = '/src/assets/sprites/starter-art.png';
      await image.decode();
      const scale = Math.min(profile.width / frame.w, profile.height / frame.h);
      const width = frame.w * scale;
      const height = frame.h * scale;
      const canvas = new OffscreenCanvas(Math.ceil(width), Math.ceil(height));
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Unable to inspect the explorer artwork');
      context.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, width, height);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      let x = 0;
      let y = 0;
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        const red = data[index] * ((profile.tint >> 16) & 255) / 255;
        const green = data[index + 1] * ((profile.tint >> 8) & 255) / 255;
        const blue = data[index + 2] * (profile.tint & 255) / 255;
        if (data[index + 3] >= 240 && red > 60
          && red > green * 1.11 && red < green * 1.4
          && green > blue * 1.22 && green < blue * 1.65) {
          x += (index / 4) % canvas.width + 0.5;
          y += Math.floor(index / 4 / canvas.width) + 0.5;
          count += 1;
        }
      }
      if (count === 0) throw new Error('Unable to locate tinted explorer pixels');
      return { x: x / count - width / 2, y: y / count - height / 2 };
    }, { frame: starterAtlas.frames.explorer.frame, profile: SPRITE_PROFILES.explorer });
    explorerOffsets.set(page, offset);
  }
  return page.evaluate((offset) => new Promise<{ x: number; y: number } | null>((resolve, reject) => {
    // Read after Phaser renders, before WebGL's drawing buffer is discarded.
    requestAnimationFrame(() => {
      const source = document.querySelector('canvas');
      if (!source) {
        reject(new Error('Unable to locate the game canvas'));
        return;
      }
      const canvas = new OffscreenCanvas(source.width, source.height);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        reject(new Error('Unable to inspect the explorer'));
        return;
      }

      context.drawImage(source, 0, 0);
      const { data } = context.getImageData(0, 0, source.width, source.height);
      let totalX = 0;
      let totalY = 0;
      let count = 0;
      for (let y = 0; y < source.height; y += 1) {
        for (let x = 0; x < source.width; x += 1) {
          const index = (y * source.width + x) * 4;
          if (data[index] > 60 && data[index] > data[index + 1] * 1.11
            && data[index] < data[index + 1] * 1.4
            && data[index + 1] > data[index + 2] * 1.22
            && data[index + 1] < data[index + 2] * 1.65) {
            totalX += x + 0.5;
            totalY += y + 0.5;
            count += 1;
          }
        }
      }

      resolve(count > 0
        ? { x: (totalX / count - offset.x) / source.width,
          y: (totalY / count - offset.y) / source.height }
        : null);
    });
  }), offset);
}

test('measures the explorer at native resolution regardless of canvas scaling', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 1100, height: 680 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await expect.poll(async () => {
      const position = await explorerPosition(page);
      return position ? Math.hypot(position.x * 1280 - 640, position.y * 720 - 360) : Infinity;
    }).toBeLessThan(1);
  }
});

async function moveExplorerTo(
  page: Page,
  axis: 'x' | 'y',
  target: number,
): Promise<void> {
  const size = axis === 'x' ? 1280 : 720;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const position = await explorerPosition(page);
    if (!position) throw new Error('Unable to find the explorer');
    const distance = target - position[axis] * size;
    if (Math.abs(distance) < 12) return;
    const key = axis === 'x' ? (distance > 0 ? 'd' : 'a') : (distance > 0 ? 's' : 'w');
    await page.keyboard.press(key, { delay: Math.min(200, Math.max(16, Math.abs(distance) * 4)) });
    await settleMovement(page);
  }
  throw new Error(`Unable to move the explorer to ${axis}=${target}`);
}

async function settleMovement(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
}

async function holdMovement(page: Page, key: string, duration: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(duration);
  await page.keyboard.up(key);
  await settleMovement(page);
}

for (const pointerMovement of ['stop-at-obstacle', 'pathfinding']) {
  test(`preserves mission keys and doors while backtracking (${pointerMovement})`, async ({ page }) => {
    test.setTimeout(90000);
    const errors = collectRuntimeErrors(page);
    await useLongMission(page);
    await page.route('**/game-config.json', (route) => route.fulfill({ json: { pointerMovement } }));
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    const status = page.locator('.mission-status');
    await expect(status).toHaveText('Room 1/2 · Visited: 1 · Keys: 0 · Open doors: 0');
    await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeHidden();
    await expect(page.getByText('Mission help', { exact: true })).toBeVisible();

    // Approach the locked door above the key, then move down to its collision face.
    await moveExplorerTo(page, 'y', 300);
    await moveExplorerTo(page, 'x', 1075);
    await moveExplorerTo(page, 'y', 360);
    const canvas = page.locator('canvas');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Unable to locate mission canvas');
    await page.mouse.click(box.x + box.width * 1110 / 1280, box.y + box.height / 2);
    await page.waitForTimeout(700);
    await expect(status).toContainText('Room 1/2');
    const blocked = await explorerPosition(page);
    expect(blocked).not.toBeNull();
    expect((blocked?.x ?? 1) * 1280).toBeLessThan(1093);

    await moveExplorerTo(page, 'x', 800);
    await expect(status).toContainText('Keys: 1');
    await moveExplorerTo(page, 'x', 1075);
    await page.mouse.click(box.x + box.width * 1110 / 1280, box.y + box.height / 2);
    await expect(status).toHaveText('Room 2/2 · Visited: 2 · Keys: 0 · Open doors: 1');
    await expect.poll(async () => (await explorerPosition(page))?.x ?? 1)
      .toBeLessThan(250 / 1280);
    await page.mouse.click(box.x + box.width * 170 / 1280, box.y + box.height / 2);
    await expect(status).toHaveText('Room 1/2 · Visited: 2 · Keys: 0 · Open doors: 1');
    await moveExplorerTo(page, 'x', 800);
    await expect(status).toContainText('Keys: 0');
    await page.mouse.click(box.x + box.width * 1110 / 1280, box.y + box.height / 2);
    await expect(status).toContainText('Room 2/2');
    await page.getByRole('button', { name: 'Back to test room', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeVisible();
    await expect.poll(async () => {
      const position = await explorerPosition(page);
      return position ? Math.hypot(position.x * 1280 - 640, position.y * 720 - 360) : Infinity;
    }).toBeLessThan(1);
    expect(errors).toEqual([]);
  });
}

test('reports missing and invalid mission data without silently using the test room', async ({ page }) => {
  let invalid = false;
  await page.route('**/levels/first-mission.json', (route) => invalid
    ? route.fulfill({ json: { id: 'broken', rooms: [] } })
    : route.fulfill({ status: 404 }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to load the mission.');
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to test room', exact: true }).click();
  await expect(page.locator('canvas')).toHaveCount(1);
  invalid = true;
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to load the mission.');
  await expect(page.locator('canvas')).toHaveCount(0);
});

async function clickRoomPoint(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Unable to locate mission canvas');
  await canvas.click({ position: { x: box.width * x / 1280, y: box.height * y / 720 } });
}

async function useLongMission(page: Page): Promise<void> {
  // These regressions test traversal, not the production mission's 60-second limit.
  await page.route('**/levels/first-mission.json', async (route) => {
    const response = await route.fetch();
    const definition = missionSchema.parse(await response.json());
    definition.startingTimeMs = 180000;
    await route.fulfill({ json: definition });
  });
}

test('renders configurable key colors under flashlight and room lighting', async ({ page }) => {
  await page.route('**/levels/first-mission.json', async (route) => {
    const response = await route.fetch();
    const definition = missionSchema.parse(await response.json());
    definition.rooms[0].keys[0].appearance = {
      sprite: 'key', tint: '#5599ff', litTint: '#ff9955',
    };
    await route.fulfill({ json: definition });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  await expect(page.locator('.mission-status')).toContainText('Room 1/2');
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Unable to locate the canvas');
  await page.mouse.move(box.x + box.width * 800 / 1280, box.y + box.height * 360 / 720);

  const coloredPixels = (dominant: 'red' | 'blue') => page.evaluate((dominant) =>
    new Promise<number>((resolve, reject) => requestAnimationFrame(() => {
      const source = document.querySelector('canvas');
      if (!source) return reject(new Error('Unable to inspect key artwork'));
      const canvas = new OffscreenCanvas(44, 44);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return reject(new Error('Unable to inspect key colors'));
      context.drawImage(source, 778, 338, 44, 44, 0, 0, 44, 44);
      const { data } = context.getImageData(0, 0, 44, 44);
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        const color = data[index + (dominant === 'red' ? 0 : 2)];
        const opposite = data[index + (dominant === 'red' ? 2 : 0)];
        if (color > 30 && color > opposite * 2) count += 1;
      }
      resolve(count);
    })), dominant);
  await expect.poll(() => coloredPixels('blue')).toBeGreaterThan(20);
  await clickRoomPoint(page, 640, 250);
  await expect(page.locator('.mission-objectives')).toContainText('Light: On', { timeout: 25000 });
  await expect.poll(() => coloredPixels('red')).toBeGreaterThan(20);
  await expect.poll(() => coloredPixels('blue')).toBe(0);
  await expect(page.locator('.mission-status')).toContainText('Keys: 0');
});

const missionExpect = expect.configure({ timeout: 25000 });

test('preserves switched lighting, requires the relic and shows a localized partial result', async ({ page }) => {
  const expect = missionExpect;
  test.setTimeout(180000);
  const errors = collectRuntimeErrors(page);
  await useLongMission(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  const status = page.locator('.mission-status');
  const objectives = page.locator('.mission-objectives');
  await expect(objectives).toContainText('Relics: 0/1');
  const region = { x: 0.7, y: 0.1, width: 0.05, height: 0.05 };
  const dark = await roomBrightness(page, region);
  await clickRoomPoint(page, 640, 250);
  await expect(objectives).toContainText('Light: On');
  await expect.poll(() => roomBrightness(page, region)).toBeGreaterThan(dark + 10);
  await clickRoomPoint(page, 800, 360);
  await expect(status).toContainText('Keys: 1');
  await clickRoomPoint(page, 1110, 360);
  await expect(status).toContainText('Room 2/2');
  await expect(objectives).toContainText('Light: Off');
  await clickRoomPoint(page, 170, 360);
  await expect(status).toContainText('Room 1/2');
  await expect(objectives).toContainText('Light: On');
  await clickRoomPoint(page, 1110, 360);
  await expect(status).toContainText('Room 2/2');

  // Bypass the exit key, then prove that the relic alone does not open the gate.
  await clickRoomPoint(page, 650, 480);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0)
    .toBeGreaterThan(625 / 1280);
  await clickRoomPoint(page, 800, 360);
  await expect(objectives).toContainText('Relics: 1/1');
  await expect(status).toContainText('Keys: 0');
  await clickRoomPoint(page, 1130, 360);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0)
    .toBeGreaterThan(1090 / 1280);
  const blockedExit = await explorerPosition(page);
  expect((blockedExit?.x ?? 1) * 1280).toBeLessThan(1093);
  await expect(page.locator('.mission-result')).toHaveCount(0);
  await expect(status).toContainText('Open doors: 1');
  await clickRoomPoint(page, 400, 360);
  await expect(status).toContainText('Keys: 1');
  await expect(objectives).toContainText('Treasure: 0/1');
  await clickRoomPoint(page, 1115, 360);
  await expect(page.getByRole('heading', { name: 'Mission completed — partial exploration' }))
    .toBeFocused();
  const stopped = await explorerPosition(page);
  if (!stopped) throw new Error('Unable to find completed mission explorer');
  await page.keyboard.press('d', { delay: 400 });
  const after = await explorerPosition(page);
  if (!after) throw new Error('Unable to find stopped explorer');
  expect(Math.hypot((after.x - stopped.x) * 1280, (after.y - stopped.y) * 720)).toBeLessThan(1);
  for (const [language, title] of [
    ['hu-HU', 'Küldetés teljesítve — részleges felderítés'],
    ['de-DE', 'Mission abgeschlossen — teilweise erkundet'],
  ]) {
    await page.evaluate((language) => {
      Object.defineProperty(navigator, 'languages', { configurable: true, value: [language] });
      window.dispatchEvent(new Event('languagechange'));
    }, language);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Zurück zum Testraum', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Neustart', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('collects optional treasure for a full result and starts a fresh replay', async ({ page }) => {
  const expect = missionExpect;
  test.setTimeout(180000);
  const errors = collectRuntimeErrors(page);
  await page.route('**/game-config.json', (route) => route.fulfill({ json: { pointerMovement: 'pathfinding' } }));
  await page.route('**/levels/first-mission.json', async (route) => {
    const response = await route.fetch();
    const definition = missionSchema.parse(await response.json());
    definition.rooms[1].items[1].appearance = { sprite: 'chest', tint: '#aaddff' };
    definition.startingTimeMs = 180000;
    await route.fulfill({ json: definition });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  const status = page.locator('.mission-status');
  const objectives = page.locator('.mission-objectives');
  await expect(status).toContainText('Room 1/2');
  await clickRoomPoint(page, 800, 360);
  await expect(status).toContainText('Keys: 1');
  await clickRoomPoint(page, 1110, 360);
  await expect(status).toContainText('Room 2/2');
  await clickRoomPoint(page, 400, 360);
  await expect(status).toContainText('Keys: 1');
  await clickRoomPoint(page, 800, 360);
  await expect(objectives).toContainText('Relics: 1/1');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await clickRoomPoint(page, 800, 500);
  await page.waitForTimeout(400);
  await expect(objectives).toContainText('Treasure: 0/1');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await clickRoomPoint(page, 800, 500);
  await expect(objectives).toContainText('Treasure: 1/1');
  await clickRoomPoint(page, 1115, 360);
  await expect(page.getByRole('heading', { name: 'Mission completed — full exploration' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Play again', exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Play again', exact: true })).toBeInViewport();
  await page.getByRole('button', { name: 'Play again', exact: true }).click();
  await expect(status).toHaveText('Room 1/2 · Visited: 1 · Keys: 0 · Open doors: 0');
  await expect(objectives).toHaveText('Relics: 0/1 · Treasure: 0/1 · Light: Off');
  await expect(page.locator('.mission-result')).toHaveCount(0);
  await clickRoomPoint(page, 800, 360);
  await expect(status).toContainText('Keys: 1');
  expect(errors).toEqual([]);
});

test('mission map pauses simulation, preserves manual pause and supports keyboard focus', async ({ page }) => {
  const errors = collectRuntimeErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  await expect(page.locator('.hud-room')).toHaveText('Room 1/2');
  const canvas = page.locator('canvas');
  await canvas.focus();
  await page.keyboard.press('Tab');
  const map = page.getByRole('dialog', { name: 'Mission map', exact: true });
  await expect(map).toBeVisible();
  await expect(map.locator('[data-map-room="entry"]')).toHaveCount(1);
  await expect(map.locator('[data-map-room="hall"]')).toHaveCount(0);
  await expect(map.locator('[data-unknown-for="passage"]')).toHaveText('?');
  const time = await page.getByRole('timer').textContent();
  const position = await explorerPosition(page);
  await map.locator('svg').click();
  await page.keyboard.press('d');
  await page.waitForTimeout(1200);
  expect(await page.getByRole('timer').textContent()).toBe(time);
  expect(await explorerPosition(page)).toEqual(position);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.getByRole('timer').textContent()).toBe(time);
  await page.keyboard.press('Tab');
  await expect(map.getByRole('button', { name: 'Close map (Esc)', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(map.getByRole('button', { name: 'Save mission', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(map).toBeHidden();
  await expect(canvas).toBeFocused();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const pausedTime = await page.getByRole('timer').textContent();
  await page.getByRole('button', { name: 'Map (Tab)', exact: true }).click();
  await map.getByRole('button', { name: 'Close map (Esc)', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.waitForTimeout(1100);
  expect(await page.getByRole('timer').textContent()).toBe(pausedTime);
  expect(errors).toEqual([]);
});

test('mission map tracks gate and lighting state across traversal, continue and backtracking', async ({ page }) => {
  test.setTimeout(120000);
  const errors = collectRuntimeErrors(page);
  await useLongMission(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start mission', exact: true }).click();
  await expect(page.locator('.hud-room')).toHaveText('Room 1/2');
  await clickRoomPoint(page, 640, 250);
  await expect(page.locator('.mission-objectives')).toContainText('Light: On', { timeout: 25000 });
  await clickRoomPoint(page, 800, 360);
  await expect(page.locator('.hud-key')).toHaveText('x1', { timeout: 25000 });
  await page.getByRole('button', { name: 'Map (Tab)', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Mission map', exact: true });
  await expect(map.locator('[data-gate-id="passage"]')).toHaveAttribute('data-state', 'unlockable');
  await expect(map.locator('[data-map-room="entry"]')).toHaveClass(/lit/);
  await map.getByRole('button', { name: 'Close map (Esc)', exact: true }).click();
  await clickRoomPoint(page, 1109, 360);
  await expect(page.locator('.hud-room')).toHaveText('Room 2/2', { timeout: 30000 });
  await page.getByRole('button', { name: 'Map (Tab)', exact: true }).click();
  await expect(map.locator('[data-gate-id="passage"][data-state="open"]')).toHaveCount(2);
  await expect(map.locator('[data-map-room="hall"]')).toHaveClass(/current/);
  await map.getByRole('button', { name: 'Save mission', exact: true }).click();
  await expect(map.getByRole('status')).toContainText('Mission saved.');
  await page.reload();
  await page.getByRole('button', { name: 'Continue saved mission', exact: true }).click();
  await expect(page.locator('.hud-room')).toHaveText('Room 2/2');
  await page.getByRole('button', { name: 'Map (Tab)', exact: true }).click();
  await expect(map.locator('[data-map-room]')).toHaveCount(2);
  await expect(map.locator('[data-gate-id="passage"][data-state="open"]')).toHaveCount(2);
  await expect(map.locator('[data-map-room="entry"]')).toHaveClass(/lit/);
  await map.getByRole('button', { name: 'Close map (Esc)', exact: true }).click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await clickRoomPoint(page, 171, 360);
  await expect(page.locator('.hud-room')).toHaveText('Room 1/2', { timeout: 25000 });
  await page.getByRole('button', { name: 'Map (Tab)', exact: true }).click();
  await expect(map.locator('[data-map-room="entry"]')).toHaveClass(/current/);
  await expect(map.locator('[data-map-room]')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test.describe('touch mission map', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('migrates a legacy save, localizes and reports map save failures without replacing it', async ({ page }) => {
    const definition = missionSchema.parse(missionData);
    const mission = new Mission(definition);
    mission.activateSwitch('entry-light');
    mission.collectKey('entry-key');
    mission.enterDoor('passage');
    const legacyDefinition = {
      ...definition,
      rooms: definition.rooms.map(({ mapPosition: _mapPosition, ...room }) => room),
    };
    const saved = {
      version: 1, missionId: definition.id, definitionSignature: JSON.stringify(legacyDefinition),
      ...mission.snapshotState(), position: { x: 220, y: 360 },
      clock: { remainingMs: 50000, elapsedMs: 10000 },
      light: { type: 'flashlight', enabled: true, aim: { x: 640, y: 360 }, elapsedSeconds: 10 },
    };
    const raw = JSON.stringify(saved);
    const key = 'sketchplorer-mission:first-mission';
    await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
    await page.goto('/');
    await page.getByRole('button', { name: 'Continue saved mission', exact: true }).tap();
    await expect(page.locator('.hud-room')).toHaveText('Room 2/2');
    await page.getByRole('button', { name: 'Map (Tab)', exact: true }).tap();
    const map = page.getByRole('dialog');
    await expect(map).toBeInViewport();
    await expect(map.locator('[data-map-room]')).toHaveCount(2);
    await expect(map.locator('[data-map-room="entry"]')).toHaveClass(/lit/);
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(raw);
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        if (key.startsWith('sketchplorer-mission:')) throw new DOMException('Storage full', 'QuotaExceededError');
        original.call(this, key, value);
      };
    });
    await map.getByRole('button', { name: 'Save mission', exact: true }).tap();
    await expect(map.getByRole('status')).toContainText('Your previous save has not been replaced.');
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(raw);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'languages', { configurable: true, value: ['de-DE'] });
      window.dispatchEvent(new Event('languagechange'));
    });
    await expect(map.getByRole('heading')).toHaveText('Missionskarte');
    await expect(map).toHaveAttribute('lang', 'de');
    await expect(map.getByRole('button', { name: 'Karte schließen (Esc)', exact: true })).toBeInViewport();
    await map.getByRole('button', { name: 'Karte schließen (Esc)', exact: true }).tap();
  });
});

test.describe('mission clock and saving', () => {
  test('counts time with the light off and freezes pause and hidden tabs', async ({ page }) => {
    test.setTimeout(60000);
    const errors = collectRuntimeErrors(page);
    await page.addInitScript(() => localStorage.setItem('sketchplorer-game',
      JSON.stringify({ state: { flashlightEnabled: false }, version: 0 })));
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    const timer = page.getByRole('timer');
    await expect(timer).toHaveText('Time: 01:00');
    await expect(timer).not.toHaveClass(/critical/);
    await expect(timer).not.toHaveText('Time: 01:00', { timeout: 15000 });
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    const pausedTime = await timer.textContent();
    await page.waitForTimeout(1200);
    await expect(timer).toHaveText(pausedTime ?? '');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    await expect(timer).toHaveText(pausedTime ?? '');
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const hiddenTime = await timer.textContent();
    await page.waitForTimeout(1500);
    await expect(timer).toHaveText(hiddenTime ?? '');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(timer).not.toHaveText(hiddenTime ?? '', { timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test('saves and continues the whole mission paused without regenerating its time bonus', async ({ page }) => {
    const expect = missionExpect;
    test.setTimeout(180000);
    const errors = collectRuntimeErrors(page);
    await page.addInitScript(() => {
      if (!localStorage.getItem('sketchplorer-game')) localStorage.setItem('sketchplorer-game',
        JSON.stringify({ state: { flashlightEnabled: false }, version: 0 }));
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    const status = page.locator('.mission-status');
    const objectives = page.locator('.mission-objectives');
    await clickRoomPoint(page, 500, 500);
    await expect(page.getByRole('status')).toHaveText('+15s');
    await clickRoomPoint(page, 640, 250);
    await expect(objectives).toContainText('Light: On');
    await clickRoomPoint(page, 800, 360);
    await expect(status).toContainText('Keys: 1');
    await expect(page.getByRole('status')).toContainText('+15s');
    await expect(status).toContainText('Open doors: 0');
    await clickRoomPoint(page, 1110, 360);
    await expect(status).toContainText('Room 2/2');
    await clickRoomPoint(page, 800, 360);
    await expect(objectives).toContainText('Relics: 1/1');
    await clickRoomPoint(page, 800, 500);
    await expect(objectives).toContainText('Treasure: 1/1');
    await clickRoomPoint(page, 600, 250);
    await expect(objectives).toContainText('Light: On');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Save mission', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Paused · Mission saved.');
    const readSaved = async () => missionSnapshotSchema.parse(await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sketchplorer-mission:first-mission') ?? 'null')));
    const saved = await readSaved();
    expect(saved.visitedRooms).toEqual(['entry', 'hall']);
    expect(saved.litRooms).toEqual(['entry', 'hall']);
    expect(saved.collectedItems).toEqual(['relic', 'treasure']);
    expect(saved.collectedBonusIds).toEqual(['entry-time']);
    expect(saved.inventory).toEqual(['hall-key']);
    expect(saved.light.enabled).toBe(false);
    await page.reload();
    await page.getByRole('button', { name: 'Continue saved mission', exact: true }).click();
    await expect(status).toHaveText('Room 2/2 · Visited: 2 · Keys: 1 · Open doors: 1');
    await expect(objectives).toHaveText('Relics: 1/1 · Treasure: 1/1 · Light: On');
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    const restoredTime = await page.getByRole('timer').textContent();
    await page.waitForTimeout(1200);
    await expect(page.getByRole('timer')).toHaveText(restoredTime ?? '');
    await page.getByRole('button', { name: 'Save mission', exact: true }).click();
    expect(await readSaved()).toEqual(saved);
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await clickRoomPoint(page, 170, 360);
    await expect(status).toContainText('Room 1/2');
    await clickRoomPoint(page, 500, 500);
    await expect.poll(async () => {
      const position = await explorerPosition(page);
      return position ? Math.hypot(position.x * 1280 - 500, position.y * 720 - 500) : Infinity;
    }).toBeLessThan(8);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Save mission', exact: true }).click();
    const after = await readSaved();
    expect(after.collectedBonusIds).toEqual(['entry-time']);
    expect(after.clock.remainingMs).toBeLessThan(saved.clock.remainingMs);
    expect(after.clock.remainingMs + after.clock.elapsedMs).toBeCloseTo(75000, 3);
    expect(after.collectedItems).toEqual(saved.collectedItems);
    expect(errors).toEqual([]);
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key.startsWith('sketchplorer-mission:')) throw new DOMException('Storage full', 'QuotaExceededError');
        original.call(this, key, value);
      };
    });
    await page.getByRole('button', { name: 'Save mission', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Unable to save. Your previous save has not been replaced.');
    expect(await readSaved()).toEqual(after);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('Unable to save mission:');
  });

  test('times out and retries the current room-entry checkpoint paused', async ({ page }) => {
    test.setTimeout(90000);
    const errors = collectRuntimeErrors(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/levels/first-mission.json', async (route) => {
      const definition = missionSchema.parse(await (await route.fetch()).json());
      definition.startingTimeMs = 8000;
      definition.rooms[0].keys[0].position = { x: 640, y: 360 };
      await route.fulfill({ json: definition });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    await expect(page.locator('.mission-status')).toContainText('Keys: 1');
    await expect(page.getByRole('status')).toContainText('A closed gate can now be unlocked.');
    await expect(page.getByRole('timer')).toHaveClass(/critical/);
    await expect(page.getByRole('timer')).toHaveCSS('opacity', '1');
    await expect.poll(() => page.evaluate(() => new Promise<number>((resolve, reject) =>
      requestAnimationFrame(() => {
        const source = document.querySelector('canvas');
        const context = new OffscreenCanvas(40, 80).getContext('2d');
        if (!source || !context) return reject(new Error('Unable to inspect gate hint'));
        context.drawImage(source, 1088, 320, 40, 80, 0, 0, 40, 80);
        const { data } = context.getImageData(0, 0, 40, 80);
        let count = 0;
        for (let index = 0; index < data.length; index += 4) {
          if (data[index + 1] > 40 && data[index + 1] > data[index] * 1.3
            && data[index + 1] > data[index + 2] * 1.05) count += 1;
        }
        resolve(count);
      })))).toBeGreaterThan(50);
    await clickRoomPoint(page, 1110, 360);
    await expect(page.locator('.mission-status')).toContainText('Room 2/2', { timeout: 30000 });
    await expect(page.getByRole('heading', { name: 'Mission failed — time ran out' })).toBeFocused({ timeout: 60000 });
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.locator('.mission-status')).toHaveText('Room 2/2 · Visited: 2 · Keys: 0 · Open doors: 1');
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Save mission', exact: true }).click();
    const snapshot = missionSnapshotSchema.parse(await page.evaluate(() =>
      JSON.parse(localStorage.getItem('sketchplorer-mission:first-mission') ?? 'null')));
    expect(snapshot.position).toEqual({ x: 220, y: 360 });
    expect(snapshot.clock.remainingMs).toBeGreaterThan(0);
    expect(snapshot.clock.remainingMs).toBeLessThan(8000);
    const time = await page.getByRole('timer').textContent();
    await page.waitForTimeout(1500);
    await expect(page.getByRole('timer')).toHaveText(time ?? '');
    expect(errors).toEqual([]);
  });

  test('prefers the manual save on retry and reports corrupt saves without overwriting them', async ({ page }) => {
    test.setTimeout(60000);
    await page.route('**/levels/first-mission.json', async (route) => {
      const definition = missionSchema.parse(await (await route.fetch()).json());
      definition.startingTimeMs = 1800;
      const model = new Mission(definition);
      model.collectKey('entry-key');
      await page.evaluate((snapshot) => localStorage.setItem('sketchplorer-mission:first-mission', JSON.stringify(snapshot)), {
        version: 1, missionId: definition.id, definitionSignature: JSON.stringify(definition),
        ...model.snapshotState(), position: { x: 800, y: 360 },
        clock: { remainingMs: 1600, elapsedMs: 200 },
        light: { type: 'flashlight', enabled: false, aim: { x: 1000, y: 360 }, elapsedSeconds: 0.2 },
      });
      await route.fulfill({ json: definition });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.locator('.mission-status')).toContainText('Keys: 1');
    await expect.poll(async () => Math.abs(((await explorerPosition(page))?.x ?? 0) * 1280 - 800)).toBeLessThan(2);
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sketchplorer-game') ?? 'null')
      .state.flashlightEnabled)).toBe(false);
    await page.evaluate(() => localStorage.setItem('sketchplorer-mission:first-mission', '{'));
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Unable to restore the mission.');
    expect(await page.evaluate(() => localStorage.getItem('sketchplorer-mission:first-mission'))).toBe('{');
  });

  test('reports missing and corrupt saves on continue and permits a fresh mission', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Continue saved mission', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText('No saved mission was found.');
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.getByRole('button', { name: 'Back to test room', exact: true }).click();
    await page.evaluate(() => localStorage.setItem('sketchplorer-mission:first-mission', '{'));
    await page.getByRole('button', { name: 'Continue saved mission', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Unable to restore the save:');
    expect(await page.evaluate(() => localStorage.getItem('sketchplorer-mission:first-mission'))).toBe('{');
    await page.getByRole('button', { name: 'Start a new mission', exact: true }).click();
    await expect(page.locator('.mission-status')).toContainText('Room 1/2');
  });
});

test('uses obstacle avoidance when configured and reloaded', async ({ page }) => {
  test.setTimeout(150000);
  const runtimeErrors = collectRuntimeErrors(page);
  let pointerMovement = 'stop-at-obstacle';
  await page.route('**/game-config.json', (route) => route.fulfill({ json: { pointerMovement } }));
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 20000 });

  pointerMovement = 'pathfinding';
  await page.reload();
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1, { timeout: 20000 });
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
    timeout: 20000,
  }).toBeGreaterThan(0.49);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Unable to locate the game canvas');
  await page.mouse.click(bounds.x + bounds.width * 465 / 1280, bounds.y + bounds.height * 195 / 720);
  await expect.poll(async () => {
    const position = await explorerPosition(page);
    return position ? Math.hypot(position.x * 1280 - 465, position.y * 720 - 195) : Infinity;
  }, { timeout: 90000 }).toBeLessThan(8);
  expect(runtimeErrors).toEqual([]);
});

test('stops mouse movement at a wall and lets the keyboard take over', async ({ page }) => {
  test.setTimeout(90000);
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Unable to locate the game canvas');
  const clickWorld = async (x: number, y: number) => {
    await page.mouse.click(bounds.x + bounds.width * x / 1280, bounds.y + bounds.height * y / 720);
  };
  const distanceTo = async (x: number, y: number) => {
    const position = await explorerPosition(page);
    return position ? Math.hypot(position.x * 1280 - x, position.y * 720 - y) : Infinity;
  };

  await clickWorld(1000, 450);
  await expect.poll(() => distanceTo(640, 360)).toBeGreaterThan(20);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await explorerPosition(page);
  await page.waitForTimeout(500);
  const stillPaused = await explorerPosition(page);
  if (!paused || !stillPaused) throw new Error('Unable to find the paused explorer');
  expect(Math.hypot(
    (stillPaused.x - paused.x) * 1280,
    (stillPaused.y - paused.y) * 720,
  )).toBeLessThan(2);
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect.poll(() => distanceTo(791, 398), { timeout: 35000 }).toBeLessThan(8);
  await page.waitForTimeout(600);
  expect(await distanceTo(791, 398)).toBeLessThan(8);

  await clickWorld(700, 398);
  await expect.poll(() => distanceTo(700, 398), { timeout: 35000 }).toBeLessThan(8);

  await clickWorld(200, 600);
  await page.keyboard.down('w');
  await page.waitForTimeout(1000);
  await page.keyboard.up('w');
  await settleMovement(page);
  const afterKeyboard = await explorerPosition(page);
  if (!afterKeyboard) throw new Error('Unable to find the explorer after keyboard input');
  await page.waitForTimeout(800);
  const stopped = await explorerPosition(page);
  if (!stopped) throw new Error('Unable to find the stopped explorer');
  expect(Math.hypot(
    (stopped.x - afterKeyboard.x) * 1280,
    (stopped.y - afterKeyboard.y) * 720,
  )).toBeLessThan(2);
  await clickWorld(200, 600);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect.poll(() => distanceTo(640, 360), { timeout: 20000 }).toBeLessThan(2);
  await page.waitForTimeout(500);
  expect(await distanceTo(640, 360)).toBeLessThan(2);
  expect(runtimeErrors).toEqual([]);
});

test.describe('touch controls', () => {
  test.use({ hasTouch: true, viewport: { width: 1100, height: 680 } });

  test('aims the flashlight at the tapped position', async ({ page }) => {
    const runtimeErrors = collectRuntimeErrors(page);
    await page.goto('/');
    const canvas = page.locator('canvas');
    await expect(canvas).toHaveCount(1);
    await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Unable to locate the game canvas');

    await page.touchscreen.tap(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.5);
    await page.waitForTimeout(100);
    await page.getByRole('button', { name: 'Pause', exact: true }).tap();
    const right = { x: 0.59, y: 0.49, width: 0.02, height: 0.02 };
    const left = { x: 0.4, y: 0.49, width: 0.02, height: 0.02 };
    expect(await roomBrightness(page, right)).toBeGreaterThan(await roomBrightness(page, left) + 1);
    expect(runtimeErrors).toEqual([]);
  });

  test('stops touch movement at a circular obstacle and preserves the destination while paused', async ({ page }) => {
    test.setTimeout(150000);
    const runtimeErrors = collectRuntimeErrors(page);
    await page.goto('/');
    const canvas = page.locator('canvas');
    await expect(canvas).toHaveCount(1);
    await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Unable to locate the game canvas');
    const tapWorld = async (x: number, y: number) => {
      await page.touchscreen.tap(bounds.x + bounds.width * x / 1280, bounds.y + bounds.height * y / 720);
    };
    const distanceTo = async (x: number, y: number) => {
      const position = await explorerPosition(page);
      return position ? Math.hypot(position.x * 1280 - x, position.y * 720 - y) : Infinity;
    };

    await tapWorld(450, 300);
    await expect.poll(() => distanceTo(450, 300), { timeout: 35000 }).toBeLessThan(8);
    await tapWorld(450, 80);
    await expect.poll(() => distanceTo(450, 300)).toBeGreaterThan(20);
    await page.getByRole('button', { name: 'Pause', exact: true }).tap();
    const paused = await explorerPosition(page);
    await tapWorld(200, 600);
    await page.waitForTimeout(500);
    const stillPaused = await explorerPosition(page);
    if (!paused || !stillPaused) throw new Error('Unable to find the paused explorer');
    expect(Math.hypot(
      (stillPaused.x - paused.x) * 1280,
      (stillPaused.y - paused.y) * 720,
    )).toBeLessThan(2);
    await page.getByRole('button', { name: 'Resume', exact: true }).tap();
    await expect.poll(() => distanceTo(450, 155), { timeout: 35000 }).toBeLessThan(8);
    await page.waitForTimeout(600);
    expect(await distanceTo(450, 155)).toBeLessThan(8);

    await tapWorld(450, 280);
    await expect.poll(() => distanceTo(450, 280), { timeout: 35000 }).toBeLessThan(8);
    await tapWorld(450, 700);
    await expect.poll(() => distanceTo(450, 662), { timeout: 35000 }).toBeLessThan(8);
    await page.waitForTimeout(600);
    expect(await distanceTo(450, 662)).toBeLessThan(8);
    await page.getByRole('button', { name: 'Restart', exact: true }).tap();
    await expect.poll(() => distanceTo(640, 360), { timeout: 20000 }).toBeLessThan(2);
    expect(runtimeErrors).toEqual([]);
  });
});

test('pauses, resumes and restarts the scene without retaining movement', async ({ page }) => {
  test.setTimeout(60000);
  const runtimeErrors = collectRuntimeErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', {
      configurable: true,
      value: ['en-US'],
    });
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  await page.keyboard.down('d');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
    timeout: 15000,
  }).toBeGreaterThan(670 / 1280);
  await page.keyboard.up('d');
  const beforePause = await explorerPosition(page);
  if (!beforePause) {
    throw new Error('Unable to find the explorer before pausing');
  }
  expect(beforePause.x * 1280).toBeGreaterThan(670);

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Paused');
  const pausedPosition = await explorerPosition(page);
  const pausedFrame = await page.locator('canvas').screenshot();
  await holdMovement(page, 'd', 800);
  const stillPausedFrame = await page.locator('canvas').screenshot();
  const stillPaused = await explorerPosition(page);
  if (!pausedPosition || !stillPaused) {
    throw new Error('Unable to find the paused explorer');
  }
  expect(Math.abs(stillPaused.x - pausedPosition.x) * 1280).toBeLessThan(1);
  const changedPixels = await page.evaluate(async ([first, second]) => {
    const images = await Promise.all([first, second].map(async (data) =>
      createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())));
    const canvas = new OffscreenCanvas(images[0].width, images[0].height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('Unable to compare paused frames');
    }
    const top = Math.ceil(canvas.height * 0.1);
    const height = canvas.height - top;
    context.drawImage(images[0], 0, 0);
    const before = context.getImageData(0, top, canvas.width, height).data;
    context.drawImage(images[1], 0, 0);
    const after = context.getImageData(0, top, canvas.width, height).data;
    let changed = 0;
    for (let index = 0; index < before.length; index += 4) {
      if (before[index] !== after[index] || before[index + 1] !== after[index + 1]
        || before[index + 2] !== after[index + 2]) {
        changed += 1;
      }
    }
    return changed;
  }, [pausedFrame.toString('base64'), stillPausedFrame.toString('base64')]);
  expect(changedPixels).toBe(0);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'languages', {
      configurable: true,
      value: ['hu-HU'],
    });
    window.dispatchEvent(new Event('languagechange'));
  });
  await expect(page.getByRole('status')).toHaveText('Szüneteltetve');
  await page.getByRole('button', { name: 'Folytatás', exact: true }).click();
  await expect(page.getByRole('status')).toBeEmpty();
  const resumedPosition = await explorerPosition(page);
  if (!resumedPosition) {
    throw new Error('Unable to find the resumed explorer');
  }
  expect(Math.abs(resumedPosition.x - stillPaused.x) * 1280).toBeLessThan(1);

  await page.keyboard.down('a');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 1, {
    timeout: 15000,
  }).toBeLessThan(resumedPosition.x - 20 / 1280);
  await page.keyboard.up('a');
  const movedAgain = await explorerPosition(page);
  if (!movedAgain) {
    throw new Error('Unable to find the explorer after resuming');
  }
  expect(movedAgain.x * 1280).toBeLessThan(resumedPosition.x * 1280 - 20);
  await page.getByRole('button', { name: 'Szünet', exact: true }).click();
  await page.getByRole('button', { name: 'Újrakezdés' }).click();
  await expect(page.getByRole('button', { name: 'Szünet', exact: true })).toHaveCount(1);
  await expect(page.locator('.game-hud')).toHaveCount(1);
  await expect.poll(async () => {
    const position = await explorerPosition(page);
    return position ? Math.abs(position.x * 1280 - 640) : Infinity;
  }).toBeLessThan(2);
  await holdMovement(page, 'd', 500);
  await page.getByRole('button', { name: 'Újrakezdés' }).click();
  await expect(page.locator('.game-hud')).toHaveCount(1);
  await expect.poll(async () => {
    const position = await explorerPosition(page);
    return position ? Math.abs(position.x * 1280 - 640) : Infinity;
  }).toBeLessThan(2);
  expect(runtimeErrors).toEqual([]);
});

test('collides with maze walls and the circular obstacle while traversing a passage', async ({ page }) => {
  test.setTimeout(90000);
  const runtimeErrors = collectRuntimeErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('sketchplorer-game', JSON.stringify({
      state: { flashlightEnabled: false },
      version: 0,
    }));
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  await page.keyboard.down('w');
  await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
    timeout: 15000,
  }).toBeLessThan(238 / 720);
  await page.keyboard.up('w');
  await settleMovement(page);
  const atWall = await explorerPosition(page);
  if (!atWall) throw new Error('Unable to find the explorer at the wall');
  expect(atWall.y * 720).toBeGreaterThan(233);
  expect(atWall.y * 720).toBeLessThan(237);

  await moveExplorerTo(page, 'x', 450);
  await page.keyboard.down('w');
  await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
    timeout: 15000,
  }).toBeLessThan(158 / 720);
  await page.keyboard.up('w');
  await settleMovement(page);
  const atCircle = await explorerPosition(page);
  if (!atCircle) throw new Error('Unable to find the explorer at the circular obstacle');
  const circleDistance = Math.hypot(atCircle.x * 1280 - 450, atCircle.y * 720 - 120);
  expect(circleDistance).toBeGreaterThan(33);
  expect(circleDistance).toBeLessThan(38);
  expect(atCircle.y * 720).toBeLessThan(200);

  await moveExplorerTo(page, 'x', 390);
  await page.keyboard.down('w');
  await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
    timeout: 15000,
  }).toBeLessThan(115 / 720);
  await page.keyboard.up('w');
  const aroundCircle = await explorerPosition(page);
  if (!aroundCircle) throw new Error('Unable to find the explorer beyond the obstacle');
  expect(aroundCircle.y * 720).toBeLessThan(115);
  expect(runtimeErrors).toEqual([]);
});

test('moves with the keyboard and stays inside the room even with the flashlight off', async ({ page }) => {
  test.setTimeout(60000);
  const runtimeErrors = collectRuntimeErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('sketchplorer-game', JSON.stringify({
      state: { flashlightEnabled: false },
      version: 0,
    }));
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);

  await moveExplorerTo(page, 'y', 330);
  await page.keyboard.down('a');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 1, {
    timeout: 30000,
  }).toBeLessThan(61 / 1280);
  const leftEdge = await explorerPosition(page);
  await page.keyboard.up('a');
  if (!leftEdge) {
    throw new Error('Unable to find the explorer at the room boundary');
  }
  expect(leftEdge.x * 1280).toBeGreaterThanOrEqual(56);

  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.16);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('w');
  await expect.poll(async () => (await explorerPosition(page))?.y ?? 1).toBeLessThan(0.45);
  await page.keyboard.up('w');
  expect(runtimeErrors).toEqual([]);
});

test('moves the flashlight with the explorer', async ({ page }) => {
  test.setTimeout(30000);
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  const bounds = await canvas.boundingBox();
  if (!bounds) {
    throw new Error('Unable to locate the game canvas');
  }
  await page.mouse.move(bounds.x + bounds.width * 0.1, bounds.y + bounds.height * 0.5);
  const targetRegion = { x: 0.55, y: 0.49, width: 0.02, height: 0.02 };
  const initialBrightness = await roomBrightness(page, targetRegion);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
    timeout: 15000,
  }).toBeGreaterThan(0.60);
  await page.keyboard.up('ArrowRight');
  await expect.poll(() => roomBrightness(page, targetRegion)).toBeGreaterThan(initialBrightness + 1);
  expect(runtimeErrors).toEqual([]);
});

test('aims the flashlight at the pointer after a room restart', async ({ page }) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Unable to locate the game canvas');

  const left = { x: 0.40, y: 0.49, width: 0.02, height: 0.02 };
  const right = { x: 0.58, y: 0.49, width: 0.02, height: 0.02 };
  const beyondRange = { x: 0.693, y: 0.495, width: 0.01, height: 0.01 };
  const outsideCone = { x: 0.59, y: 0.574, width: 0.006, height: 0.006 };
  const aim = async (x: number) => {
    await page.mouse.move(bounds.x + bounds.width * x, bounds.y + bounds.height * 0.5);
  };
  const expectAiming = async (lit: typeof left, unlit: typeof left) => {
    await expect.poll(async () =>
      (await roomBrightness(page, lit)) - (await roomBrightness(page, unlit)),
    ).toBeGreaterThan(1);
  };

  await aim(0.1);
  await expectAiming(left, right);
  const darkFar = await roomBrightness(page, beyondRange);
  const darkOutside = await roomBrightness(page, outsideCone);
  await aim(0.9);
  await expectAiming(right, left);
  expect(Math.abs(await roomBrightness(page, beyondRange) - darkFar)).toBeLessThan(0.5);
  expect(Math.abs(await roomBrightness(page, outsideCone) - darkOutside)).toBeLessThan(0.5);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await aim(0.1);
  await expectAiming(left, right);
  expect(runtimeErrors).toEqual([]);
});

test('applies the persisted flashlight setting to the scene', async ({ page }) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');

  async function loadWithFlashlight(enabled: boolean): Promise<void> {
    await page.evaluate((value) => {
      localStorage.setItem('sketchplorer-game', JSON.stringify({
        state: { flashlightEnabled: value },
        version: 0,
      }));
    }, enabled);
    await page.reload();
    const canvas = page.locator('canvas');
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toBeVisible();
    const bounds = await canvas.boundingBox();
    if (!bounds) {
      throw new Error('Unable to locate the game canvas');
    }
    await expect.poll(() => roomBrightness(page, {
      x: 0.498, y: 0.498, width: 0.004, height: 0.004,
    })).toBeGreaterThan(50);
    await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5);
    await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.5);
  }

  const targetRegion = { x: 0.58, y: 0.48, width: 0.03, height: 0.04 };
  await loadWithFlashlight(false);
  const unlitBrightness = await roomBrightness(page, targetRegion);
  await loadWithFlashlight(true);
  await expect.poll(() => roomBrightness(page, targetRegion)).toBeGreaterThan(unlitBrightness + 1);
  expect(runtimeErrors).toEqual([]);
});

test('renders the exploration scene with WebGL without runtime errors', async ({
  page,
}) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');

  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toBeVisible();
  await expect(page.locator('.game-hud')).toHaveCount(1);

  const webglVersion = await canvas.evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) {
      throw new Error('Expected a canvas element');
    }

    const context =
      element.getContext('webgl2') ?? element.getContext('webgl');

    return context?.getParameter(context.VERSION) ?? null;
  });
  expect(webglVersion).toMatch(/^WebGL/);

  await expect
    .poll(() => page.evaluate(() => new Promise<number>((resolve, reject) => {
      requestAnimationFrame(() => {
        const source = document.querySelector('canvas');
        if (!source) {
          reject(new Error('Unable to locate the game canvas'));
          return;
        }
        const pixels = new OffscreenCanvas(source.width, source.height);
        const context = pixels.getContext('2d', { willReadFrequently: true });
        if (!context) {
          reject(new Error('Unable to inspect the game canvas'));
          return;
        }
        context.drawImage(source, 0, 0);
        const { data } = context.getImageData(0, 0, source.width, source.height);
        const colors = new Set<number>();
        const sampleStep = Math.max(1, Math.floor(source.width / 100));
        for (let y = 0; y < source.height; y += sampleStep) {
          for (let x = 0; x < source.width; x += sampleStep) {
            const pixel = (y * source.width + x) * 4;
            colors.add((data[pixel] << 16) | (data[pixel + 1] << 8) | data[pixel + 2]);
          }
        }
        resolve(colors.size);
      });
    })))
    .toBeGreaterThan(10);

  expect(runtimeErrors).toEqual([]);
});

test('keeps the fixed game resolution and fits the canvas at different viewports', async ({
  page,
}) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');

  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toBeVisible();
  const viewportSizes = [
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
    { width: 1600, height: 900 },
    { width: 800, height: 300 },
  ];

  for (const viewport of viewportSizes) {
    await page.setViewportSize(viewport);

    const scale = Math.min(
      viewport.width / 1280,
      viewport.height / 720,
    );
    const expectedWidth = 1280 * scale;
    const expectedHeight = 720 * scale;

    await expect.poll(async () => canvas.evaluate((element, expected) => {
      if (!(element instanceof HTMLCanvasElement)) {
        throw new Error('Expected a canvas element');
      }

      const bounds = element.getBoundingClientRect();
      const deviations = [
        Math.abs(element.width - 1280),
        Math.abs(element.height - 720),
        Math.abs(bounds.width - expected.width),
        Math.abs(bounds.height - expected.height),
        Math.abs(bounds.left - expected.left),
        Math.abs(bounds.top - expected.top),
      ];

      return Math.max(...deviations);
    }, {
      width: expectedWidth,
      height: expectedHeight,
      left: (viewport.width - expectedWidth) / 2,
      top: (viewport.height - expectedHeight) / 2,
    })).toBeLessThanOrEqual(1);
  }

  expect(runtimeErrors).toEqual([]);
});
