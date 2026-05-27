import type { ProviderId } from './types';

export interface ModelPricing {
  inputPerMTok: number;
  outputPerMTok: number;
}

// Manually maintained. Dollars per million tokens. Update as providers change pricing.
// Models not listed are billed as 0 in cost math — add entries before relying on totals.
export const PRICING: Record<ProviderId, Record<string, ModelPricing>> = {
  anthropic: {
    'claude-opus-4-5-20250929': { inputPerMTok: 15, outputPerMTok: 75 },
    'claude-sonnet-4-5-20250929': { inputPerMTok: 3, outputPerMTok: 15 },
    'claude-haiku-4-5-20251001': { inputPerMTok: 1, outputPerMTok: 5 },
  },
  google: {
    'gemini-2.5-pro': { inputPerMTok: 1.25, outputPerMTok: 5 },
    'gemini-2.5-flash': { inputPerMTok: 0.15, outputPerMTok: 0.6 },
  },
  openrouter: {
    // OpenRouter prices vary by upstream model; add the ones you use.
  },
};

export function costOf(
  provider: ProviderId,
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const p = PRICING[provider]?.[model];
  if (!p) return 0;
  return (inputTokens * p.inputPerMTok + outputTokens * p.outputPerMTok) / 1_000_000;
}
