/**
 * Smoke test for all three LLM clients. Run with API keys in env:
 *   ANTHROPIC_API_KEY=... GOOGLE_API_KEY=... OPENROUTER_API_KEY=... \
 *     npx tsx scripts/smoke-llm.ts
 *
 * A provider with no key is skipped. Prints streamed text + usage per provider.
 */
import { buildRegistry, readKeysFromEnv } from '../server/llm/registry';
import type { ProviderId, TextDelta } from '../shared/types';

const TARGETS: { provider: ProviderId; model: string }[] = [
  { provider: 'anthropic', model: 'claude-haiku-4-5-20251001' },
  { provider: 'google', model: 'gemini-2.5-flash' },
  { provider: 'openrouter', model: 'openai/gpt-4o-mini' },
];

const PROMPT = 'Respond with exactly the word "pong".';

async function runOne(provider: ProviderId, model: string, client: ReturnType<typeof buildRegistry>[ProviderId]): Promise<void> {
  const start = Date.now();
  let text = '';
  let usage: { inputTokens: number; outputTokens: number } | null = null;

  for await (const delta of client.stream({
    model,
    system: 'You are a terse assistant.',
    messages: [{ role: 'user', content: PROMPT }],
    maxTokens: 32,
  }) as AsyncIterable<TextDelta>) {
    if (delta.type === 'text') text += delta.text;
    else if (delta.type === 'usage') usage = delta;
    else if (delta.type === 'error') throw new Error(delta.message);
  }

  const elapsed = Date.now() - start;
  console.log(`[${provider}/${model}] "${text.trim()}" (${elapsed}ms, usage=${JSON.stringify(usage)})`);
}

async function main(): Promise<void> {
  const keys = readKeysFromEnv();
  const registry = buildRegistry(keys);
  let failures = 0;

  for (const { provider, model } of TARGETS) {
    if (!keys[provider]) {
      console.log(`[${provider}] skipped — no API key in env`);
      continue;
    }
    try {
      await runOne(provider, model, registry[provider]);
    } catch (err) {
      failures += 1;
      console.error(`[${provider}] FAILED:`, err instanceof Error ? err.message : err);
    }
  }

  process.exit(failures > 0 ? 1 : 0);
}

main();
