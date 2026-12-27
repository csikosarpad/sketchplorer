import { expect, test, type Page } from '@playwright/test';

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

async function roomBrightness(
  page: Page,
  region: { x: number; y: number; width: number; height: number },
): Promise<number> {
  const screenshot = await page.locator('canvas').screenshot();

  return page.evaluate(async ({ base64Image, region }) => {
    const image = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${base64Image}`)).blob(),
    );
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
      throw new Error('Unable to inspect the canvas screenshot');
    }

    context.drawImage(image, 0, 0);
    const x = Math.floor(image.width * region.x);
    const y = Math.floor(image.height * region.y);
    const width = Math.max(1, Math.floor(image.width * region.width));
    const height = Math.max(1, Math.floor(image.height * region.height));
    const { data } = context.getImageData(x, y, width, height);
    let brightness = 0;

    for (let i = 0; i < data.length; i += 4) {
      brightness += data[i] + data[i + 1] + data[i + 2];
    }

    return brightness / (width * height * 3);
  }, { base64Image: screenshot.toString('base64'), region });
}

async function explorerPosition(page: Page): Promise<{ x: number; y: number } | null> {
  const screenshot = await page.locator('canvas').screenshot();
  return page.evaluate(async (base64Image) => {
    const image = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${base64Image}`)).blob(),
    );
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('Unable to inspect the explorer');
    }

    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let totalX = 0;
    let totalY = 0;
    let count = 0;
    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        const index = (y * image.width + x) * 4;
        if (data[index] >= 200 && data[index] <= 220
          && data[index + 1] >= 170 && data[index + 1] <= 195
          && data[index + 2] >= 125 && data[index + 2] <= 150) {
          totalX += x;
          totalY += y;
          count += 1;
        }
      }
    }

    return count > 0
      ? { x: totalX / count / image.width, y: totalY / count / image.height }
      : null;
  }, screenshot.toString('base64'));
}

async function moveExplorerTo(
  page: Page,
  axis: 'x' | 'y',
  target: number,
): Promise<void> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const position = await explorerPosition(page);
    if (!position) {
      throw new Error('Unable to find the explorer');
    }

    const current = position[axis] * (axis === 'x' ? 1280 : 720);
    const distance = target - current;
    if (Math.abs(distance) < 12) {
      return;
    }

    const key = axis === 'x'
      ? (distance > 0 ? 'd' : 'a')
      : (distance > 0 ? 's' : 'w');
    await page.keyboard.down(key);
    await page.waitForTimeout(Math.min(900, Math.max(50, Math.abs(distance) * 3.5)));
    await page.keyboard.up(key);
  }
  throw new Error(`Unable to move the explorer to ${axis}=${target}`);
}

async function holdMovement(page: Page, key: string, duration: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(duration);
  await page.keyboard.up(key);
}

test('collides with both obstacle shapes and can walk around them', async ({ page }) => {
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
  await moveExplorerTo(page, 'x', 934);

  await holdMovement(page, 'w', 800);
  const atCircle = await explorerPosition(page);
  if (!atCircle) {
    throw new Error('Unable to find the explorer at the circular obstacle');
  }
  const circleDistance = Math.hypot(
    atCircle.x * 1280 - 934,
    atCircle.y * 720 - 178,
  );
  expect(circleDistance).toBeGreaterThan(58);
  expect(circleDistance).toBeLessThan(70);
  expect(atCircle.y * 720).toBeGreaterThan(178);

  await holdMovement(page, 's', 2200);
  const atRectangle = await explorerPosition(page);
  if (!atRectangle) {
    throw new Error('Unable to find the explorer at the rectangular obstacle');
  }
  expect(atRectangle.y * 720).toBeGreaterThan(453);
  expect(atRectangle.y * 720).toBeLessThan(458);

  await moveExplorerTo(page, 'x', 800);
  await holdMovement(page, 's', 1100);
  const aroundRectangle = await explorerPosition(page);
  if (!aroundRectangle) {
    throw new Error('Unable to find the explorer after moving around the obstacle');
  }
  expect(aroundRectangle.y * 720).toBeGreaterThan(562);

  await moveExplorerTo(page, 'x', 270);
  await holdMovement(page, 'w', 2500);
  const atUpperRectangle = await explorerPosition(page);
  if (!atUpperRectangle) {
    throw new Error('Unable to find the explorer at the upper obstacle');
  }
  expect(atUpperRectangle.y * 720).toBeGreaterThan(211);
  expect(atUpperRectangle.y * 720).toBeLessThan(216);
  expect(runtimeErrors).toEqual([]);
});

test('moves with the keyboard and stays inside the room even with the flashlight off', async ({ page }) => {
  test.setTimeout(30000);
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

  await page.keyboard.down('d');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
    timeout: 15000,
  }).toBeGreaterThan(1218 / 1280);
  const rightEdge = await explorerPosition(page);
  await page.keyboard.up('d');
  if (!rightEdge) {
    throw new Error('Unable to find the explorer at the room boundary');
  }
  expect(rightEdge.x * 1280).toBeLessThanOrEqual(1221);

  await page.keyboard.down('ArrowLeft');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 1).toBeLessThan(0.9);
  await page.keyboard.up('ArrowLeft');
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
  const targetRegion = { x: 0.6, y: 0.47, width: 0.03, height: 0.06 };
  const initialBrightness = await roomBrightness(page, targetRegion);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
    timeout: 15000,
  }).toBeGreaterThan(0.72);
  await page.keyboard.up('ArrowRight');
  await expect.poll(() => roomBrightness(page, targetRegion)).toBeGreaterThan(initialBrightness + 1);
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

  const targetRegion = { x: 0.65, y: 0.4, width: 0.15, height: 0.2 };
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
  await expect(canvas).toBeVisible();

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
    .poll(async () => {
      const screenshot = await canvas.screenshot();

      return page.evaluate(async (base64Image) => {
        const image = await createImageBitmap(
          await (await fetch(`data:image/png;base64,${base64Image}`)).blob(),
        );
        const pixels = new OffscreenCanvas(image.width, image.height);
        const context = pixels.getContext('2d', { willReadFrequently: true });

        if (!context) {
          throw new Error('Unable to inspect the canvas screenshot');
        }

        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(
          0,
          0,
          image.width,
          image.height,
        );
        const colors = new Set<number>();
        const sampleStep = Math.max(1, Math.floor(image.width / 100));

        for (let y = 0; y < image.height; y += sampleStep) {
          for (let x = 0; x < image.width; x += sampleStep) {
            const pixel = (y * image.width + x) * 4;
            colors.add(
              (data[pixel] << 16) | (data[pixel + 1] << 8) | data[pixel + 2],
            );
          }
        }

        return colors.size;
      }, screenshot.toString('base64'));
    })
    .toBeGreaterThan(10);

  expect(runtimeErrors).toEqual([]);
});

test('keeps the fixed game resolution and fits the canvas at different viewports', async ({
  page,
}) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');

  const canvas = page.locator('canvas');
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
