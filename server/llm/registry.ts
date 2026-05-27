import type { LLMClient, LLMRegistry } from './types';
import type { Model, ProviderId, StreamOpts, TextDelta } from '@shared/types';
import { AnthropicClient } from './anthropic';
import { GoogleClient } from './google';
import { OpenRouterClient } from './openrouter';

export type ApiKeys = Partial<Record<ProviderId, string>>;

class MissingKeyClient implements LLMClient {
  constructor(public readonly id: ProviderId) {}
  async listModels(): Promise<Model[]> {
    return [];
  }
  // eslint-disable-next-line require-yield
  async *stream(_opts: StreamOpts): AsyncIterable<TextDelta> {
    throw new Error(`Missing API key for provider "${this.id}". Set it in /settings.`);
  }
}

export function buildRegistry(keys: ApiKeys): LLMRegistry {
  return {
    anthropic: keys.anthropic ? new AnthropicClient(keys.anthropic) : new MissingKeyClient('anthropic'),
    google: keys.google ? new GoogleClient(keys.google) : new MissingKeyClient('google'),
    openrouter: keys.openrouter
      ? new OpenRouterClient(keys.openrouter)
      : new MissingKeyClient('openrouter'),
  };
}

export function readKeysFromEnv(): ApiKeys {
  return {
    anthropic: process.env.ANTHROPIC_API_KEY,
    google: process.env.GOOGLE_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
  };
}
