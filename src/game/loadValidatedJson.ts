import type { z } from 'zod';

export async function loadValidatedJson<T>(
  url: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<T> {
  signal.throwIfAborted();
  const response = await fetch(url, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`JSON request failed (${url}): ${response.status}`);
  const data: unknown = await response.json();
  signal.throwIfAborted();
  return schema.parse(data);
}
