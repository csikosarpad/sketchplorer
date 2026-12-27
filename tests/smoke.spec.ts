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

test('navigates around obstacles by mouse and lets the keyboard take over', async ({ page }) => {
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

  await clickWorld(1000, 600);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.52);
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
  await expect.poll(() => distanceTo(1000, 600), { timeout: 35000 }).toBeLessThan(8);

  await clickWorld(1000, 500);
  await expect.poll(() => distanceTo(1000, 449.9), { timeout: 35000 }).toBeLessThan(8);

  await clickWorld(200, 600);
  await holdMovement(page, 'w', 400);
  const afterKeyboard = await explorerPosition(page);
  if (!afterKeyboard) throw new Error('Unable to find the explorer after keyboard input');
  expect(afterKeyboard.y * 720).toBeLessThan(430);
  await page.waitForTimeout(800);
  const stopped = await explorerPosition(page);
  if (!stopped) throw new Error('Unable to find the stopped explorer');
  expect(Math.hypot(
    (stopped.x - afterKeyboard.x) * 1280,
    (stopped.y - afterKeyboard.y) * 720,
  )).toBeLessThan(2);
  await clickWorld(200, 600);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect.poll(() => distanceTo(640, 360)).toBeLessThan(2);
  await page.waitForTimeout(500);
  expect(await distanceTo(640, 360)).toBeLessThan(2);
  expect(runtimeErrors).toEqual([]);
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
  await holdMovement(page, 'd', 600);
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
  await page.getByRole('button', { name: 'Folytatás' }).click();
  await expect(page.getByRole('status')).toBeEmpty();
  const resumedPosition = await explorerPosition(page);
  if (!resumedPosition) {
    throw new Error('Unable to find the resumed explorer');
  }
  expect(Math.abs(resumedPosition.x - stillPaused.x) * 1280).toBeLessThan(1);

  await holdMovement(page, 'a', 500);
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

test('aims the flashlight at the pointer after a room restart', async ({ page }) => {
  const runtimeErrors = collectRuntimeErrors(page);
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Unable to locate the game canvas');

  const left = { x: 0.33, y: 0.48, width: 0.04, height: 0.04 };
  const right = { x: 0.63, y: 0.48, width: 0.04, height: 0.04 };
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
  await aim(0.9);
  await expectAiming(right, left);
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
  await expect(canvas).toHaveCount(1);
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
