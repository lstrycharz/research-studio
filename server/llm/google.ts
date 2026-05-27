import { GoogleGenAI } from '@google/genai';
import type { LLMClient } from './types';
import type { Model, StreamOpts, TextDelta } from '@shared/types';

export class GoogleClient implements LLMClient {
  readonly id = 'google' as const;
  private readonly sdk: GoogleGenAI;

  constructor(apiKey: string) {
    this.sdk = new GoogleGenAI({ apiKey });
  }

  async listModels(): Promise<Model[]> {
    return [
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', contextWindow: 1_000_000 },
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', contextWindow: 1_000_000 },
    ];
  }

  async *stream(opts: StreamOpts): AsyncIterable<TextDelta> {
    const contents = opts.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const result = await this.sdk.models.generateContentStream({
      model: opts.model,
      contents,
      config: {
        systemInstruction: opts.system || undefined,
        maxOutputTokens: opts.maxTokens,
        abortSignal: opts.signal,
      },
    });

    let inputTokens = 0;
    let outputTokens = 0;

    for await (const chunk of result) {
      const text = chunk.text;
      if (text) yield { type: 'text', text };
      const usage = chunk.usageMetadata;
      if (usage) {
        inputTokens = usage.promptTokenCount ?? inputTokens;
        outputTokens = usage.candidatesTokenCount ?? outputTokens;
      }
    }

    yield { type: 'usage', inputTokens, outputTokens };
    yield { type: 'done' };
  }
}
