import { describe, it, expect } from 'vitest';
import { RoleRouter, isDegenerate, diversityOf } from './router';
import type { LLMClient, LLMRegistry } from './types';
import type { ProviderId, RoleAssignments } from '@shared/types';

function fakeClient(id: ProviderId): LLMClient {
  return {
    id,
    listModels: async () => [],
    stream: async function* () {
      yield { type: 'done' };
    },
  };
}

const fakeRegistry: LLMRegistry = {
  anthropic: fakeClient('anthropic'),
  google: fakeClient('google'),
  openrouter: fakeClient('openrouter'),
};

const A_OPUS = { provider: 'anthropic' as const, model: 'claude-opus-4-5' };
const A_SONNET = { provider: 'anthropic' as const, model: 'claude-sonnet-4-5' };
const G_PRO = { provider: 'google' as const, model: 'gemini-2.5-pro' };

describe('isDegenerate', () => {
  it('flags_same_provider_and_same_model_as_degenerate', () => {
    expect(isDegenerate({ thinker: A_OPUS, critic: A_OPUS })).toBe(true);
  });

  it('allows_same_provider_with_different_model', () => {
    expect(isDegenerate({ thinker: A_OPUS, critic: A_SONNET })).toBe(false);
  });

  it('allows_different_providers', () => {
    expect(isDegenerate({ thinker: G_PRO, critic: A_OPUS })).toBe(false);
  });
});

describe('diversityOf', () => {
  it('returns_green_when_providers_differ', () => {
    expect(diversityOf({ thinker: G_PRO, critic: A_OPUS })).toBe('green');
  });

  it('returns_amber_when_provider_matches_but_model_differs', () => {
    expect(diversityOf({ thinker: A_OPUS, critic: A_SONNET })).toBe('amber');
  });
});

describe('RoleRouter', () => {
  it('throws_when_construction_uses_degenerate_assignments', () => {
    expect(
      () =>
        new RoleRouter({ thinker: A_OPUS, critic: A_OPUS } as RoleAssignments, fakeRegistry),
    ).toThrow(/same provider and model/i);
  });

  it('maps_role_to_client_by_provider', () => {
    const router = new RoleRouter({ thinker: G_PRO, critic: A_OPUS }, fakeRegistry);
    expect(router.clientFor('thinker').id).toBe('google');
    expect(router.clientFor('critic').id).toBe('anthropic');
  });

  it('exposes_model_for_role', () => {
    const router = new RoleRouter({ thinker: G_PRO, critic: A_OPUS }, fakeRegistry);
    expect(router.modelFor('thinker')).toBe('gemini-2.5-pro');
    expect(router.modelFor('critic')).toBe('claude-opus-4-5');
  });
});
