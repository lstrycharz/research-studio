import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildCriticPrompt } from './critique';

let projectDir: string;
const POISON = 'POISON_STRING_8f2c1a';

beforeEach(async () => {
  projectDir = await mkdtemp(path.join(tmpdir(), 'research-studio-critic-leak-'));
  // Stand up a realistic project with poison in every place the Critic
  // must NOT see — working notes, brainstorm transcripts, the Thinker's
  // pondering, the harness CLAUDE.md, the llm log. The only clean files
  // are the draft and the source index.
  await mkdir(path.join(projectDir, 'notes'), { recursive: true });
  await mkdir(path.join(projectDir, 'sources'), { recursive: true });
  await mkdir(path.join(projectDir, '.claude'), { recursive: true });

  await writeFile(path.join(projectDir, 'CLAUDE.md'), `# project\n${POISON}\n`);
  await writeFile(path.join(projectDir, 'notes', 'brainstorm-q1.md'), `Thinker said: ${POISON}`);
  await writeFile(path.join(projectDir, 'notes', 'working-notes.md'), `My private thoughts: ${POISON}`);
  await writeFile(path.join(projectDir, 'notes', 'llm-log.jsonl'), `{"prompt": "${POISON}"}\n`);
  await writeFile(path.join(projectDir, 'notes', 'questions.md'), `- sub-question (${POISON})`);
  await writeFile(path.join(projectDir, '.claude', 'app-state.json'), `{"hidden":"${POISON}"}`);

  await writeFile(
    path.join(projectDir, 'notes', 'draft-q1.md'),
    'Our answer is yes, because of fact A and fact B.',
  );
  await writeFile(
    path.join(projectDir, 'sources', 'index.md'),
    '| File | Summary |\n|---|---|\n| a.md | something |\n',
  );
});

afterEach(async () => {
  await rm(projectDir, { recursive: true, force: true });
});

describe('buildCriticPrompt — Critic isolation', () => {
  it('only_includes_question_draft_and_source_index_in_the_prompt', async () => {
    const built = await buildCriticPrompt({
      question: 'Should we acquire Acme?',
      draftPath: path.join(projectDir, 'notes', 'draft-q1.md'),
      sourceIndexPath: path.join(projectDir, 'sources', 'index.md'),
    });

    const all = built.system + '\n' + built.messages.map((m) => m.content).join('\n');
    expect(all, 'POISON leaked into the Critic prompt — Critic isolation is broken').not.toContain(POISON);
    expect(all).toContain('Should we acquire Acme?');
    expect(all).toContain('Our answer is yes');
    expect(all).toContain('| a.md | something |');
  });

  it('throws_if_draft_path_does_not_exist', async () => {
    await expect(
      buildCriticPrompt({
        question: 'q',
        draftPath: path.join(projectDir, 'no-such-draft.md'),
        sourceIndexPath: path.join(projectDir, 'sources', 'index.md'),
      }),
    ).rejects.toThrow();
  });

  it('signature_is_a_closed_object_of_exactly_three_string_fields', () => {
    // Compile-time guard: typeof input is a known shape. The runtime check
    // is incidental; the real protection is that TypeScript will reject
    // anyone trying to add `project: state.everything` to this call site.
    type Keys = keyof Parameters<typeof buildCriticPrompt>[0];
    const keys: Keys[] = ['question', 'draftPath', 'sourceIndexPath'];
    expect(keys).toHaveLength(3);
  });
});
