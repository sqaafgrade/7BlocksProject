// ============================================================
// server/cache.ts
// In-memory SHA-256 hash-keyed LRU response cache (100 entries)
// Per EFFICIENCY.md §1: sub-10ms repeat response latency
// ============================================================

import { createHash } from 'node:crypto';

export interface CacheEntry<T> {
  data: T;
  cachedAt: number;
}

const MAX_CACHE_ENTRIES = 100;
export const adviceCache = new Map<string, CacheEntry<unknown>>();

export function hashPayload(obj: unknown): string {
  return createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 16);
}

export function getCached<T>(key: string): T | null {
  const entry = adviceCache.get(key);
  if (!entry) return null;
  adviceCache.delete(key);
  adviceCache.set(key, entry);
  return entry.data as T;
}

export function setCached<T>(key: string, data: T): void {
  if (adviceCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = adviceCache.keys().next().value;
    if (oldestKey !== undefined) {
      adviceCache.delete(oldestKey);
    }
  }
  adviceCache.set(key, { data, cachedAt: Date.now() });
}
