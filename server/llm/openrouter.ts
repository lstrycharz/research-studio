import type { LLMClient } from './types';
import type { Model, StreamOpts, TextDelta } from '@shared/types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export class OpenRouterClient implements LLMClient {
  readonly id = 'openrouter' as const;
  constructor(private readonly apiKey: string) {}

  async listModels(): Promise<Model[]> {
    // Static list of common targets; OpenRouter has hundreds. Edit as you use them.
    return [
      { id: 'openai/gpt-4o', name: 'OpenAI GPT-4o (via OpenRouter)', contextWindow: 128_000 },
      { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5 (via OpenRouter)', contextWindow: 200_000 },
      { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro (via OpenRouter)', contextWindow: 1_000_000 },
    ];
  }

  async *stream(opts: StreamOpts): AsyncIterable<TextDelta> {
    const messages = [
      ...(opts.system ? [{ role: 'system' as const, content: opts.system }] : []),
      ...opts.messages,
    ];

    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${this.apiKey}`,
        'content-type': 'application/json',
        'http-referer': 'http://localhost:5173',
        'x-title': 'Claude Research Studio',
      },
      body: JSON.stringify({
        model: opts.model,
        messages,
        max_tokens: opts.maxTokens,
        stream: true,
      }),
      signal: opts.signal,
    });

    if (!res.ok || !res.body) {
      const detail = res.body ? await res.text() : `status ${res.status}`;
      throw new Error(`OpenRouter request failed: ${detail}`);
    }

    let inputTokens = 0;
    let outputTokens = 0;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let nl: number;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const evt = JSON.parse(payload);
          const text = evt.choices?.[0]?.delta?.content;
          if (text) yield { type: 'text', text };
          if (evt.usage) {
            inputTokens = evt.usage.prompt_tokens ?? inputTokens;
            outputTokens = evt.usage.completion_tokens ?? outputTokens;
          }
        } catch {
          // ignore malformed SSE event
        }
      }
    }

    yield { type: 'usage', inputTokens, outputTokens };
    yield { type: 'done' };
  }
}
