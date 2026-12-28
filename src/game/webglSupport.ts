export function isWebglAvailable(): boolean {
  if (!window.WebGLRenderingContext) {
    return false;
  }

  try {
    const context = document.createElement('canvas').getContext('webgl');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch (error) {
    console.error('Unable to check WebGL availability:', error);
    return false;
  }
}
