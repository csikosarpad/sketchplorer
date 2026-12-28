import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';

import { expect, test } from '@playwright/test';
import { build } from 'vite';

test('production build loads its assets and configuration from a subdirectory', async ({ page }, testInfo) => {
  test.setTimeout(120000);
  const directory = testInfo.outputPath('site');
  await build({
    logLevel: 'error',
    build: { outDir: directory, emptyOutDir: false },
  });

  const prefix = '/sketchplorer/';
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
  };
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (!pathname.startsWith(prefix)) {
      response.writeHead(404).end();
      return;
    }

    const file = resolve(directory, decodeURIComponent(pathname.slice(prefix.length)) || 'index.html');
    const path = relative(directory, file);
    if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
      response.writeHead(403).end();
      return;
    }

    try {
      const content = await readFile(file);
      response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
      response.end(content);
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        response.writeHead(404).end();
      } else {
        response.writeHead(500).end();
      }
    }
  });
  await new Promise<void>((resolveServer) => server.listen(0, '127.0.0.1', resolveServer));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Unable to start the test server');
    const responses = new Map<string, number>();
    const errors: string[] = [];
    page.on('response', (response) => responses.set(new URL(response.url()).pathname, response.status()));
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(`http://127.0.0.1:${address.port}${prefix}`);
    await expect(page.locator('canvas')).toHaveCount(1, { timeout: 30000 });
    expect(responses.get(`${prefix}game-config.json`)).toBe(200);
    expect(responses.get(`${prefix}levels/test-room.json`)).toBe(200);
    expect([...responses].some(([path, status]) =>
      path.startsWith(`${prefix}assets/`) && path.endsWith('.js') && status === 200)).toBe(true);
    expect([...responses].some(([path, status]) =>
      path.startsWith(`${prefix}assets/`) && path.endsWith('.css') && status === 200)).toBe(true);
    await page.getByRole('button', { name: 'Start mission', exact: true }).click();
    await expect(page.locator('.mission-status')).toContainText('Room 1/2');
    expect([...responses].some(([path, status]) =>
      path.startsWith(`${prefix}assets/starter-art-`) && path.endsWith('.png') && status === 200)).toBe(true);
    expect(responses.get(`${prefix}levels/first-mission.json`)).toBe(200);
    expect(errors).toEqual([]);
  } finally {
    await new Promise<void>((resolveServer, reject) => server.close((error) => {
      if (error) reject(error);
      else resolveServer();
    }));
  }
});
