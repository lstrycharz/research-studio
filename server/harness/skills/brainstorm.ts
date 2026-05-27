import fs from 'node:fs/promises';
import path from 'node:path';
import { readResource } from '../resources';
import {
  DEFAULT_BRAINSTORM_SKILL,
  DEFAULT_SOURCE_DISCIPLINE,
  DEFAULT_THINKING_RULES,
} from './defaults';
import type { BuiltPrompt } from './types';

export interface BrainstormInput {
  projectDir: string;
  primaryQuestion: string;
  subQuestion: string;
}

export async function buildBrainstormPrompt(input: BrainstormInput): Promise<BuiltPrompt> {
  const skill = (await readResource('skills/brainstorm/SKILL.md')) ?? DEFAULT_BRAINSTORM_SKILL;
  const rules = (await readResource('references/global/thinking-rules.md')) ?? DEFAULT_THINKING_RULES;
  const sourceDiscipline =
    (await readResource('references/global/source-discipline.md')) ?? DEFAULT_SOURCE_DISCIPLINE;

  const sourceIndexPath = path.join(input.projectDir, 'sources', 'index.md');
  const sourceIndex = await fs
    .readFile(sourceIndexPath, 'utf-8')
    .catch(() => '(sources/index.md not generated yet)');

  const system = `${rules}\n\n${sourceDiscipline}\n\n${skill}`.trim();

  const user = [
    `<primary_question>\n${input.primaryQuestion}\n</primary_question>`,
    `<sub_question>\n${input.subQuestion}\n</sub_question>`,
    `<sources_index>\n${sourceIndex}\n</sources_index>`,
  ].join('\n\n');

  return { system, messages: [{ role: 'user', content: user }] };
}
