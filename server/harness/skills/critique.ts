/**
 * ⚠️ LOAD-BEARING WALL — DO NOT WEAKEN ⚠️
 *
 * The Critic's value comes from its independence. If the Critic ever sees
 * the Thinker's working notes, brainstorm transcript, internal reasoning,
 * or any project-wide context blob, the entire product is silently broken
 * (the Critic will mirror the Thinker's blind spots instead of attacking
 * them).
 *
 * Protections, all of which must stay in place:
 *
 *   1. CLOSED INPUT SHAPE: `CriticInput` has exactly three fields.
 *      `buildCriticPrompt` is the only function that builds the prompt.
 *      Never add a `project`, `context`, `state`, or `notes` field here.
 *
 *   2. DISK-READ DRAFT: the draft and source index are read from disk
 *      *inside* this function, by path. Callers never pass the contents.
 *      This kills the "renderer passed the streaming buffer instead of
 *      the persisted file" failure mode.
 *
 *   3. LEAK UNIT TEST: see `critique.test.ts`. A poison string is planted
 *      in every kind of file *except* the draft and source index, and we
 *      assert it never appears in the prompt. If you change this module,
 *      run that test before you commit.
 *
 *   4. SCHEMA HARD-BLOCK: settings rejects same-provider + same-model
 *      assignments for Thinker and Critic. Enforced in `secrets.ts` and
 *      `llm/router.ts`.
 *
 * See `~/.claude/plans/here-is-a-plan-sharded-river.md` ("Critic isolation
 * — load-bearing wall") for the full reasoning.
 */
import fs from 'node:fs/promises';
import { readResource } from '../resources';
import { DEFAULT_CRITIQUE_SKILL, DEFAULT_THINKING_RULES } from './defaults';
import type { BuiltPrompt } from './types';

export interface CriticInput {
  question: string;
  draftPath: string;
  sourceIndexPath: string;
}

export async function buildCriticPrompt(input: CriticInput): Promise<BuiltPrompt> {
  const skill = (await readResource('skills/critique/SKILL.md')) ?? DEFAULT_CRITIQUE_SKILL;
  const thinkingRules =
    (await readResource('references/global/critic-prompt.md')) ?? DEFAULT_THINKING_RULES;

  const draft = await fs.readFile(input.draftPath, 'utf-8');
  const sourceIndex = await fs.readFile(input.sourceIndexPath, 'utf-8');

  const system = `${thinkingRules}\n\n${skill}`.trim();

  const user = [
    `<question>\n${input.question}\n</question>`,
    `<sources_index>\n${sourceIndex}\n</sources_index>`,
    `<draft>\n${draft}\n</draft>`,
  ].join('\n\n');

  return {
    system,
    messages: [{ role: 'user', content: user }],
  };
}
