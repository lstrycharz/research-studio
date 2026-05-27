import fs from 'node:fs/promises';
import path from 'node:path';
import type { ProviderId, TextDelta } from '@shared/types';
import type { LLMClient } from '../llm/types';
import { costOf } from '@shared/pricing';
import { appendLLMLog } from '../log';
import { recordCost } from '../state/costs';
import type { BuiltPrompt } from './skills/types';

export type SkillName = 'intake' | 'brainstorm' | 'critique' | 'synthesize';

export interface SkillRunOpts {
  projectDir: string;
  skill: SkillName;
  role: 'thinker' | 'critic';
  client: LLMClient;
  providerId: ProviderId;
  model: string;
  prompt: BuiltPrompt;
  maxTokens: number;
  outputPath?: string;
  signal?: AbortSignal;
}

export async function* runSkill(opts: SkillRunOpts): AsyncIterable<TextDelta> {
  const timestamp = new Date().toISOString();
  let fullText = '';
  let usage = { inputTokens: 0, outputTokens: 0 };
  let errorMessage: string | null = null;

  try {
    for await (const delta of opts.client.stream({
      model: opts.model,
      system: opts.prompt.system,
      messages: opts.prompt.messages,
      maxTokens: opts.maxTokens,
      signal: opts.signal,
    })) {
      if (delta.type === 'text') {
        fullText += delta.text;
      } else if (delta.type === 'usage') {
        usage = { inputTokens: delta.inputTokens, outputTokens: delta.outputTokens };
      } else if (delta.type === 'error') {
        errorMessage = delta.message;
      }
      yield delta;
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : String(err);
    yield { type: 'error', message: errorMessage };
  }

  // Persist the response body to disk for downstream skills (e.g. critique
  // reads brainstorm output, synthesize reads draft + critique).
  if (opts.outputPath && fullText) {
    await fs.mkdir(path.dirname(opts.outputPath), { recursive: true });
    await fs.writeFile(opts.outputPath, fullText, 'utf-8');
  }

  const costUsd = costOf(opts.providerId, opts.model, usage.inputTokens, usage.outputTokens);

  await appendLLMLog(opts.projectDir, {
    timestamp,
    skill: opts.skill,
    role: opts.role,
    provider: opts.providerId,
    model: opts.model,
    system: opts.prompt.system,
    messages: opts.prompt.messages,
    responseText: fullText,
    usage,
    costUsd,
    error: errorMessage ?? undefined,
  }).catch(() => {
    /* logging never breaks the stream */
  });

  await recordCost(opts.projectDir, {
    timestamp,
    role: opts.role,
    provider: opts.providerId,
    model: opts.model,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    costUsd,
  }).catch(() => {
    /* costs are best-effort */
  });
}
