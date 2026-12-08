export function parsePage(value: unknown, fallback = 1): number {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) return fallback;
  return page;
}

export function parsePageSize(value: unknown, fallback = 20, max = 50): number {
  const size = Number(value);
  if (!Number.isInteger(size) || size < 1) return fallback;
  return Math.min(size, max);
}
