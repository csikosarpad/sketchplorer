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
