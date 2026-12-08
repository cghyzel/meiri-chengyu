/** mulberry32: small deterministic PRNG, identical on every platform (R-02). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Weighted random order without replacement (Efraimidis–Spirakis): each item gets key u^(1/w) and items
 * are sorted by key, highest first. Heavier items tend to come earlier; every item appears exactly once (R-03, R-39).
 */
export function weightedShuffle<T>(items: readonly T[], weight: (item: T) => number, seed: number): T[] {
  const rand = mulberry32(seed);
  return items
    .map((item) => ({ item, key: Math.pow(rand(), 1 / Math.max(weight(item), 1e-9)) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.item);
}

/** Fisher–Yates shuffle with a seeded PRNG; returns a new array. */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = items.slice();
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
