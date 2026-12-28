export function movementVelocity(
  horizontal: number,
  vertical: number,
  speed: number,
): { x: number; y: number } {
  const length = Math.hypot(horizontal, vertical);
  if (length === 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: horizontal * speed / length,
    y: vertical * speed / length,
  };
}
