import type { ProviderId, Model, StreamOpts, TextDelta } from '@shared/types';

export interface LLMClient {
  readonly id: ProviderId;
  listModels(): Promise<Model[]>;
  stream(opts: StreamOpts): AsyncIterable<TextDelta>;
}

export type LLMRegistry = Record<ProviderId, LLMClient>;
