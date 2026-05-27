import { describe, it, expect } from 'vitest';
import { createLLMRoutes } from './llm';
import type { LLMClient, LLMRegistry } from '../llm/types';
import type { ProviderId, TextDelta } from '@shared/types';

function makeClient(id: ProviderId, deltas: TextDelta[]): LLMClient {
  return {
    id,
    listModels: async () => [],
    stream: async function* () {
      for (const d of deltas) yield d;
    },
  };
}

function makeErrorClient(id: ProviderId, message: string): LLMClient {
  return {
    id,
    listModels: async () => [],
    stream: async function* () {
      yield { type: 'text', text: 'partial' };
      throw new Error(message);
    },
  };
}

function registryWith(client: LLMClient): LLMRegistry {
  const empty = (id: ProviderId): LLMClient => makeClient(id, []);
  return {
    anthropic: client.id === 'anthropic' ? client : empty('anthropic'),
    google: client.id === 'google' ? client : empty('google'),
    openrouter: client.id === 'openrouter' ? client : empty('openrouter'),
  };
}

async function readLines(res: Response): Promise<TextDelta[]> {
  const text = await res.text();
  return text
    .trim()
    .split('\n')
    .filter((l) => l.length > 0)
    .map((l) => JSON.parse(l) as TextDelta);
}

describe('POST /stream', () => {
  it('pipes_deltas_as_ndjson', async () => {
    const client = makeClient('anthropic', [
      { type: 'text', text: 'hello' },
      { type: 'text', text: ' world' },
      { type: 'usage', inputTokens: 10, outputTokens: 5 },
      { type: 'done' },
    ]);
    const app = createLLMRoutes(() => registryWith(client));
    const res = await app.request('/stream', {
      method: 'POST',
      body: JSON.stringify({
        provider: 'anthropic',
        model: 'x',
        system: 's',
        messages: [{ role: 'user', content: 'hi' }],
        maxTokens: 100,
      }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/application\/x-ndjson/);
    const lines = await readLines(res);
    expect(lines).toEqual([
      { type: 'text', text: 'hello' },
      { type: 'text', text: ' world' },
      { type: 'usage', inputTokens: 10, outputTokens: 5 },
      { type: 'done' },
    ]);
  });

  it('emits_error_delta_when_stream_throws', async () => {
    const client = makeErrorClient('anthropic', 'boom');
    const app = createLLMRoutes(() => registryWith(client));
    const res = await app.request('/stream', {
      method: 'POST',
      body: JSON.stringify({
        provider: 'anthropic',
        model: 'x',
        system: '',
        messages: [],
        maxTokens: 1,
      }),
      headers: { 'content-type': 'application/json' },
    });
    const lines = await readLines(res);
    expect(lines[0]).toEqual({ type: 'text', text: 'partial' });
    expect(lines[1]).toEqual({ type: 'error', message: 'boom' });
  });

  it('rejects_unknown_provider', async () => {
    const app = createLLMRoutes(() => registryWith(makeClient('anthropic', [])));
    const res = await app.request('/stream', {
      method: 'POST',
      body: JSON.stringify({
        provider: 'unknown',
        model: 'x',
        system: '',
        messages: [],
        maxTokens: 1,
      }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });
});
