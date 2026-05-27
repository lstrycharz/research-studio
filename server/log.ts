import fs from 'node:fs/promises';
import path from 'node:path';
import type { ProviderId } from '@shared/types';
import type { ChatMessage } from './harness/skills/types';

export interface LLMLogEntry {
  timestamp: string;
  skill: string;
  role: 'thinker' | 'critic';
  provider: ProviderId;
  model: string;
  system: string;
  messages: ChatMessage[];
  responseText: string;
  usage: { inputTokens: number; outputTokens: number };
  costUsd: number;
  error?: string;
}

export async function appendLLMLog(projectDir: string, entry: LLMLogEntry): Promise<void> {
  await fs.appendFile(
    path.join(projectDir, 'notes', 'llm-log.jsonl'),
    JSON.stringify(entry) + '\n',
    'utf-8',
  );
}
