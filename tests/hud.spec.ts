import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`renders the sketch HUD without blocking movement at ${viewport.width}px`, async ({ page }) => {
    test.setTimeout(60000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'languages', { configurable: true, value: ['en-US'] });
      localStorage.setItem('sketchplorer-game', JSON.stringify({ state: { flashlightEnabled: false }, version: 0 }));
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    await expect(page.locator('.hud-room')).toHaveText('Room 1/2');
    await expect(page.locator('.hud-key')).toHaveText('x0');
    await expect(page.locator('.hud-scroll')).toHaveText('0/1');
    await expect(page.locator('.hud-treasure')).toHaveText('0/1');
    await expect(page.getByRole('img', { name: 'Flashlight: Off', exact: true })).toBeVisible();
    await expect(page.locator('.hud-instructions')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Map (Tab)', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /torch/i })).toHaveCount(0);
    const canvas = page.locator('canvas');
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Unable to locate game canvas');
    await canvas.click({ position: { x: bounds.width * 800 / 1280, y: bounds.height / 2 } });
    await expect(page.locator('.hud-key')).toHaveText('x1', { timeout: 25000 });
    await expect(page.getByRole('timer').locator('svg')).toHaveCount(1);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeInViewport();
    const header = await page.locator('.game-hud-header').boundingBox();
    const footer = await page.locator('.game-hud-footer').boundingBox();
    const room = await page.locator('.hud-room').boundingBox();
    const save = await page.getByRole('button', { name: 'Save mission', exact: true }).boundingBox();
    if (!header || !footer || !room || !save) throw new Error('Unable to measure HUD layout');
    expect(header.y + header.height).toBeLessThan(footer.y);
    expect(room.x + room.width).toBeLessThan(save.x);
    expect(save.x + save.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
    await expect(page.locator('.hud-instructions')).toBeInViewport();
    expect(errors).toEqual([]);
  });
}
