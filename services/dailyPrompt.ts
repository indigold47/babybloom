import { JournalPrompt } from '@/types/database';

/**
 * Deterministic tiny string hash. Same seed → same index.
 * Used so a user sees the same "prompt of the day" on every app open.
 */
function hashString(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  // Force positive
  return Math.abs(hash);
}

/**
 * Pick a daily prompt from the cached library.
 *
 * Rules:
 * - Only active prompts are eligible.
 * - Prompts in `dismissedIds` are filtered out.
 * - If all active prompts are dismissed, we fall back to the full active pool
 *   rather than returning null, so the user always sees *something*.
 * - Selection is deterministic for a given (pool, seed) pair so the UI is
 *   stable across re-renders within the same day.
 */
export function pickDailyPrompt(
  prompts: JournalPrompt[],
  dismissedIds: string[],
  seed: string
): JournalPrompt | null {
  const active = prompts.filter((p) => p.is_active);
  if (active.length === 0) return null;

  const dismissedSet = new Set(dismissedIds);
  const eligible = active.filter((p) => !dismissedSet.has(p.id));
  const pool = eligible.length > 0 ? eligible : active;

  const index = hashString(seed) % pool.length;
  return pool[index];
}
