import { pickDailyPrompt } from '@/services/dailyPrompt';
import { JournalPrompt } from '@/types/database';

const mkPrompt = (id: string): JournalPrompt => ({
  id,
  prompt_text: `Prompt ${id}`,
  theme: 'memories',
  is_active: true,
});

describe('pickDailyPrompt', () => {
  it('returns null when there are no prompts', () => {
    expect(pickDailyPrompt([], [], 'seed-1')).toBeNull();
  });

  it('returns a prompt that is not in the dismissed list', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b'), mkPrompt('c')];
    const picked = pickDailyPrompt(prompts, ['a', 'b'], 'seed-1');
    expect(picked?.id).toBe('c');
  });

  it('returns the same prompt for the same seed (stable per-day)', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b'), mkPrompt('c'), mkPrompt('d')];
    const first = pickDailyPrompt(prompts, [], '2026-04-09');
    const second = pickDailyPrompt(prompts, [], '2026-04-09');
    expect(first?.id).toBe(second?.id);
  });

  it('returns a different prompt for a different seed (over time)', () => {
    const prompts = Array.from({ length: 20 }, (_, i) => mkPrompt(String(i)));
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const picked = pickDailyPrompt(prompts, [], `seed-${i}`);
      if (picked) seen.add(picked.id);
    }
    // At least two distinct prompts should appear across 10 seeds.
    expect(seen.size).toBeGreaterThan(1);
  });

  it('skips inactive prompts', () => {
    const prompts: JournalPrompt[] = [
      { id: 'a', prompt_text: 'a', theme: null, is_active: false },
      { id: 'b', prompt_text: 'b', theme: null, is_active: true },
    ];
    const picked = pickDailyPrompt(prompts, [], 'x');
    expect(picked?.id).toBe('b');
  });

  it('falls back to the full active pool when every prompt is dismissed', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b')];
    const picked = pickDailyPrompt(prompts, ['a', 'b'], 'seed-1');
    expect(picked).not.toBeNull();
    expect(['a', 'b']).toContain(picked!.id);
  });
});
