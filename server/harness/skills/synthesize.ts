import fs from 'node:fs/promises';
import { readResource } from '../resources';
import {
  DEFAULT_SOURCE_DISCIPLINE,
  DEFAULT_SYNTHESIZE_SKILL,
  DEFAULT_THINKING_RULES,
} from './defaults';
import type { BuiltPrompt } from './types';

export interface SynthesizeInput {
  question: string;
  draftPath: string;
  critiquePath: string;
}

export async function buildSynthesizePrompt(input: SynthesizeInput): Promise<BuiltPrompt> {
  const skill = (await readResource('skills/synthesize/SKILL.md')) ?? DEFAULT_SYNTHESIZE_SKILL;
  const rules = (await readResource('references/global/thinking-rules.md')) ?? DEFAULT_THINKING_RULES;
  const sourceDiscipline =
    (await readResource('references/global/source-discipline.md')) ?? DEFAULT_SOURCE_DISCIPLINE;

  const draft = await fs.readFile(input.draftPath, 'utf-8');
  const critique = await fs.readFile(input.critiquePath, 'utf-8');

  const system = `${rules}\n\n${sourceDiscipline}\n\n${skill}`.trim();
  const user = [
    `<question>\n${input.question}\n</question>`,
    `<draft>\n${draft}\n</draft>`,
    `<critique>\n${critique}\n</critique>`,
  ].join('\n\n');

  return { system, messages: [{ role: 'user', content: user }] };
}
