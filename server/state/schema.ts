import { z } from 'zod';
import { CURRENT_VERSION } from './migrate';

const ProviderEnum = z.enum(['anthropic', 'google', 'openrouter']);

export const CostRunSchema = z.object({
  timestamp: z.string(),
  role: z.enum(['thinker', 'critic']).optional(),
  provider: ProviderEnum,
  model: z.string(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  costUsd: z.number().nonnegative(),
});

export const PushbackSchema = z.object({
  timestamp: z.string(),
  findingId: z.string(),
  reason: z.string(),
});

export const AppStateSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  createdAt: z.string(),
  primaryQuestion: z.string(),
  costs: z.object({
    runs: z.array(CostRunSchema),
  }),
  pushbacks: z.array(PushbackSchema),
});

export type AppState = z.infer<typeof AppStateSchema>;

export function emptyAppState(primaryQuestion: string, now: Date = new Date()): AppState {
  return {
    schemaVersion: CURRENT_VERSION,
    createdAt: now.toISOString(),
    primaryQuestion,
    costs: { runs: [] },
    pushbacks: [],
  };
}
