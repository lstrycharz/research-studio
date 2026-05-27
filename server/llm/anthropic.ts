import Anthropic from '@anthropic-ai/sdk';
import type { LLMClient } from './types';
import type { Model, StreamOpts, TextDelta } from '@shared/types';

export class AnthropicClient implements LLMClient {
  readonly id = 'anthropic' as const;
  private readonly sdk: Anthropic;

  constructor(apiKey: string) {
    this.sdk = new Anthropic({ apiKey });
  }

  async listModels(): Promise<Model[]> {
    return [
      { id: 'claude-opus-4-5-20250929', name: 'Claude Opus 4.5', contextWindow: 200_000 },
      { id: 'claude-sonnet-4-5-20250929', name: 'Claude Sonnet 4.5', contextWindow: 200_000 },
      { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', contextWindow: 200_000 },
    ];
  }

  async *stream(opts: StreamOpts): AsyncIterable<TextDelta> {
    let inputTokens = 0;
    let outputTokens = 0;
    const stream = this.sdk.messages.stream(
      {
        model: opts.model,
        max_tokens: opts.maxTokens,
        system: opts.system || undefined,
        messages: opts.messages,
      },
      { signal: opts.signal },
    );

    for await (const event of stream) {
      if (event.type === 'message_start') {
        inputTokens = event.message.usage?.input_tokens ?? 0;
      } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield { type: 'text', text: event.delta.text };
      } else if (event.type === 'message_delta') {
        outputTokens = event.usage?.output_tokens ?? outputTokens;
      }
    }

    yield { type: 'usage', inputTokens, outputTokens };
    yield { type: 'done' };
  }
}
