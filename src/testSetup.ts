import { vi } from 'vitest';

declare const jsdom: { readonly window: { readonly localStorage: Storage } };

// Vitest aliases window to globalThis; jsdom.window retains browser storage.
vi.stubGlobal('localStorage', jsdom.window.localStorage);
