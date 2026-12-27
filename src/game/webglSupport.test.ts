import { afterEach, describe, expect, it, vi } from 'vitest';

import { isWebglAvailable } from './webglSupport';

describe('isWebglAvailable', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('rejects a browser that cannot create a WebGL context', () => {
    vi.stubGlobal('WebGLRenderingContext', function WebGLRenderingContext() {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    expect(isWebglAvailable()).toBe(false);
  });

  it('reports an exception during the availability check', () => {
    const error = new Error('Context creation failed');
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('WebGLRenderingContext', function WebGLRenderingContext() {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw error;
    });

    expect(isWebglAvailable()).toBe(false);
    expect(report).toHaveBeenCalledWith('Unable to check WebGL availability:', error);
  });
});
