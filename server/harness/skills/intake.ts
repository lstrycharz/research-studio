import fs from 'node:fs/promises';
import path from 'node:path';
import { readResource } from '../resources';
import {
  DEFAULT_INTAKE_SKILL,
  DEFAULT_SOURCE_DISCIPLINE,
  DEFAULT_THINKING_RULES,
} from './defaults';
import type { BuiltPrompt } from './types';

export interface IntakeInput {
  projectDir: string;
}

export async function buildIntakePrompt(input: IntakeInput): Promise<BuiltPrompt> {
  const skill = (await readResource('skills/intake/SKILL.md')) ?? DEFAULT_INTAKE_SKILL;
  const rules = (await readResource('references/global/thinking-rules.md')) ?? DEFAULT_THINKING_RULES;
  const sourceDiscipline =
    (await readResource('references/global/source-discipline.md')) ?? DEFAULT_SOURCE_DISCIPLINE;

  const sourcesDir = path.join(input.projectDir, 'sources');
  const entries = (await fs.readdir(sourcesDir))
    .filter((e) => e !== 'index.md')
    .sort();

  const fileBlocks: string[] = [];
  for (const entry of entries) {
    const buf = await fs.readFile(path.join(sourcesDir, entry));
    const text = buf.toString('utf-8');
    const head = text.split('\n').slice(0, 200).join('\n');
    fileBlocks.push(`<file path="sources/${entry}">\n${head}\n</file>`);
  }

  const system = `${rules}\n\n${sourceDiscipline}\n\n${skill}`.trim();
  const user = fileBlocks.length === 0 ? '(no sources yet)' : fileBlocks.join('\n\n');

  return { system, messages: [{ role: 'user', content: user }] };
}
