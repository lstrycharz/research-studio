export type ProviderId = 'anthropic' | 'google' | 'openrouter';

export type Role = 'thinker' | 'critic';

export interface RoleConfig {
  provider: ProviderId;
  model: string;
}

export interface RoleAssignments {
  thinker: RoleConfig;
  critic: RoleConfig;
}

export type DiversityLevel = 'green' | 'amber' | 'red';

export type TextDelta =
  | { type: 'text'; text: string }
  | { type: 'usage'; inputTokens: number; outputTokens: number }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface StreamOpts {
  model: string;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  maxTokens: number;
  signal?: AbortSignal;
}

export interface Model {
  id: string;
  name: string;
  contextWindow: number;
}

export interface Settings {
  keys: Partial<Record<ProviderId, string>>;
  roles?: RoleAssignments;
}
