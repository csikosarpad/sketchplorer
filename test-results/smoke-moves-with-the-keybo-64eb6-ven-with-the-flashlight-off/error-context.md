# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> moves with the keyboard and stays inside the room even with the flashlight off
- Location: tests\smoke.spec.ts:476:1

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 0.04765625
Received:   0.14782327586206895

Call Log:
- Timeout 15000ms exceeded while waiting on the predicate
```

# Page snapshot

```yaml
- main [ref=e3]:
  - generic [ref=e4]:
    - generic:
      - generic:
        - status
        - button "Pause" [ref=e6] [cursor=pointer]
        - button "Restart" [ref=e7] [cursor=pointer]
```

# Test source

```ts
  393 |   await page.getByRole('button', { name: 'Folytatás' }).click();
  394 |   await expect(page.getByRole('status')).toBeEmpty();
  395 |   const resumedPosition = await explorerPosition(page);
  396 |   if (!resumedPosition) {
  397 |     throw new Error('Unable to find the resumed explorer');
  398 |   }
  399 |   expect(Math.abs(resumedPosition.x - stillPaused.x) * 1280).toBeLessThan(1);
  400 | 
  401 |   await page.keyboard.down('a');
  402 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 1, {
  403 |     timeout: 15000,
  404 |   }).toBeLessThan(resumedPosition.x - 20 / 1280);
  405 |   await page.keyboard.up('a');
  406 |   const movedAgain = await explorerPosition(page);
  407 |   if (!movedAgain) {
  408 |     throw new Error('Unable to find the explorer after resuming');
  409 |   }
  410 |   expect(movedAgain.x * 1280).toBeLessThan(resumedPosition.x * 1280 - 20);
  411 |   await page.getByRole('button', { name: 'Szünet', exact: true }).click();
  412 |   await page.getByRole('button', { name: 'Újrakezdés' }).click();
  413 |   await expect(page.getByRole('button', { name: 'Szünet', exact: true })).toHaveCount(1);
  414 |   await expect(page.locator('.game-hud')).toHaveCount(1);
  415 |   await expect.poll(async () => {
  416 |     const position = await explorerPosition(page);
  417 |     return position ? Math.abs(position.x * 1280 - 640) : Infinity;
  418 |   }).toBeLessThan(2);
  419 |   await holdMovement(page, 'd', 500);
  420 |   await page.getByRole('button', { name: 'Újrakezdés' }).click();
  421 |   await expect(page.locator('.game-hud')).toHaveCount(1);
  422 |   await expect.poll(async () => {
  423 |     const position = await explorerPosition(page);
  424 |     return position ? Math.abs(position.x * 1280 - 640) : Infinity;
  425 |   }).toBeLessThan(2);
  426 |   expect(runtimeErrors).toEqual([]);
  427 | });
  428 | 
  429 | test('collides with maze walls and the circular obstacle while traversing a passage', async ({ page }) => {
  430 |   test.setTimeout(90000);
  431 |   const runtimeErrors = collectRuntimeErrors(page);
  432 |   await page.addInitScript(() => {
  433 |     localStorage.setItem('sketchplorer-game', JSON.stringify({
  434 |       state: { flashlightEnabled: false },
  435 |       version: 0,
  436 |     }));
  437 |   });
  438 |   await page.goto('/');
  439 |   await expect(page.locator('canvas')).toHaveCount(1);
  440 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  441 |   await page.keyboard.down('w');
  442 |   await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
  443 |     timeout: 15000,
  444 |   }).toBeLessThan(238 / 720);
  445 |   await page.keyboard.up('w');
  446 |   const atWall = await explorerPosition(page);
  447 |   if (!atWall) throw new Error('Unable to find the explorer at the wall');
  448 |   expect(atWall.y * 720).toBeGreaterThan(233);
  449 |   expect(atWall.y * 720).toBeLessThan(237);
  450 | 
  451 |   await moveExplorerTo(page, 'x', 450);
  452 |   await page.keyboard.down('w');
  453 |   await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
  454 |     timeout: 15000,
  455 |   }).toBeLessThan(158 / 720);
  456 |   await page.keyboard.up('w');
  457 |   const atCircle = await explorerPosition(page);
  458 |   if (!atCircle) throw new Error('Unable to find the explorer at the circular obstacle');
  459 |   const circleDistance = Math.hypot(atCircle.x * 1280 - 450, atCircle.y * 720 - 120);
  460 |   expect(circleDistance).toBeGreaterThan(33);
  461 |   expect(circleDistance).toBeLessThan(38);
  462 |   expect(atCircle.y * 720).toBeLessThan(200);
  463 | 
  464 |   await moveExplorerTo(page, 'x', 390);
  465 |   await page.keyboard.down('w');
  466 |   await expect.poll(async () => (await explorerPosition(page))?.y ?? 1, {
  467 |     timeout: 15000,
  468 |   }).toBeLessThan(115 / 720);
  469 |   await page.keyboard.up('w');
  470 |   const aroundCircle = await explorerPosition(page);
  471 |   if (!aroundCircle) throw new Error('Unable to find the explorer beyond the obstacle');
  472 |   expect(aroundCircle.y * 720).toBeLessThan(115);
  473 |   expect(runtimeErrors).toEqual([]);
  474 | });
  475 | 
  476 | test('moves with the keyboard and stays inside the room even with the flashlight off', async ({ page }) => {
  477 |   test.setTimeout(30000);
  478 |   const runtimeErrors = collectRuntimeErrors(page);
  479 |   await page.addInitScript(() => {
  480 |     localStorage.setItem('sketchplorer-game', JSON.stringify({
  481 |       state: { flashlightEnabled: false },
  482 |       version: 0,
  483 |     }));
  484 |   });
  485 |   await page.goto('/');
  486 |   await expect(page.locator('canvas')).toHaveCount(1);
  487 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  488 | 
  489 |   await holdMovement(page, 'w', 200);
  490 |   await page.keyboard.down('a');
  491 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 1, {
  492 |     timeout: 15000,
> 493 |   }).toBeLessThan(61 / 1280);
      |      ^ Error: expect(received).toBeLessThan(expected)
  494 |   const leftEdge = await explorerPosition(page);
  495 |   await page.keyboard.up('a');
  496 |   if (!leftEdge) {
  497 |     throw new Error('Unable to find the explorer at the room boundary');
  498 |   }
  499 |   expect(leftEdge.x * 1280).toBeGreaterThanOrEqual(56);
  500 | 
  501 |   await page.keyboard.down('ArrowRight');
  502 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.16);
  503 |   await page.keyboard.up('ArrowRight');
  504 |   await page.keyboard.down('w');
  505 |   await expect.poll(async () => (await explorerPosition(page))?.y ?? 1).toBeLessThan(0.45);
  506 |   await page.keyboard.up('w');
  507 |   expect(runtimeErrors).toEqual([]);
  508 | });
  509 | 
  510 | test('moves the flashlight with the explorer', async ({ page }) => {
  511 |   test.setTimeout(30000);
  512 |   const runtimeErrors = collectRuntimeErrors(page);
  513 |   await page.goto('/');
  514 |   const canvas = page.locator('canvas');
  515 |   await expect(canvas).toHaveCount(1);
  516 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  517 |   const bounds = await canvas.boundingBox();
  518 |   if (!bounds) {
  519 |     throw new Error('Unable to locate the game canvas');
  520 |   }
  521 |   await page.mouse.move(bounds.x + bounds.width * 0.1, bounds.y + bounds.height * 0.5);
  522 |   const targetRegion = { x: 0.55, y: 0.49, width: 0.02, height: 0.02 };
  523 |   const initialBrightness = await roomBrightness(page, targetRegion);
  524 |   await page.keyboard.down('ArrowRight');
  525 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0, {
  526 |     timeout: 15000,
  527 |   }).toBeGreaterThan(0.60);
  528 |   await page.keyboard.up('ArrowRight');
  529 |   await expect.poll(() => roomBrightness(page, targetRegion)).toBeGreaterThan(initialBrightness + 1);
  530 |   expect(runtimeErrors).toEqual([]);
  531 | });
  532 | 
  533 | test('aims the flashlight at the pointer after a room restart', async ({ page }) => {
  534 |   const runtimeErrors = collectRuntimeErrors(page);
  535 |   await page.goto('/');
  536 |   const canvas = page.locator('canvas');
  537 |   await expect(canvas).toHaveCount(1);
  538 |   await expect.poll(async () => (await explorerPosition(page))?.x ?? 0).toBeGreaterThan(0.49);
  539 |   const bounds = await canvas.boundingBox();
  540 |   if (!bounds) throw new Error('Unable to locate the game canvas');
  541 | 
  542 |   const left = { x: 0.40, y: 0.49, width: 0.02, height: 0.02 };
  543 |   const right = { x: 0.58, y: 0.49, width: 0.02, height: 0.02 };
  544 |   const beyondRange = { x: 0.693, y: 0.495, width: 0.01, height: 0.01 };
  545 |   const outsideCone = { x: 0.59, y: 0.574, width: 0.006, height: 0.006 };
  546 |   const aim = async (x: number) => {
  547 |     await page.mouse.move(bounds.x + bounds.width * x, bounds.y + bounds.height * 0.5);
  548 |   };
  549 |   const expectAiming = async (lit: typeof left, unlit: typeof left) => {
  550 |     await expect.poll(async () =>
  551 |       (await roomBrightness(page, lit)) - (await roomBrightness(page, unlit)),
  552 |     ).toBeGreaterThan(1);
  553 |   };
  554 | 
  555 |   await aim(0.1);
  556 |   await expectAiming(left, right);
  557 |   const darkFar = await roomBrightness(page, beyondRange);
  558 |   const darkOutside = await roomBrightness(page, outsideCone);
  559 |   await aim(0.9);
  560 |   await expectAiming(right, left);
  561 |   expect(Math.abs(await roomBrightness(page, beyondRange) - darkFar)).toBeLessThan(0.5);
  562 |   expect(Math.abs(await roomBrightness(page, outsideCone) - darkOutside)).toBeLessThan(0.5);
  563 |   await page.getByRole('button', { name: 'Restart', exact: true }).click();
  564 |   await aim(0.1);
  565 |   await expectAiming(left, right);
  566 |   expect(runtimeErrors).toEqual([]);
  567 | });
  568 | 
  569 | test('applies the persisted flashlight setting to the scene', async ({ page }) => {
  570 |   const runtimeErrors = collectRuntimeErrors(page);
  571 |   await page.goto('/');
  572 | 
  573 |   async function loadWithFlashlight(enabled: boolean): Promise<void> {
  574 |     await page.evaluate((value) => {
  575 |       localStorage.setItem('sketchplorer-game', JSON.stringify({
  576 |         state: { flashlightEnabled: value },
  577 |         version: 0,
  578 |       }));
  579 |     }, enabled);
  580 |     await page.reload();
  581 |     const canvas = page.locator('canvas');
  582 |     await expect(canvas).toHaveCount(1);
  583 |     await expect(canvas).toBeVisible();
  584 |     const bounds = await canvas.boundingBox();
  585 |     if (!bounds) {
  586 |       throw new Error('Unable to locate the game canvas');
  587 |     }
  588 |     await expect.poll(() => roomBrightness(page, {
  589 |       x: 0.498, y: 0.498, width: 0.004, height: 0.004,
  590 |     })).toBeGreaterThan(50);
  591 |     await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5);
  592 |     await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.5);
  593 |   }
```