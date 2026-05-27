import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { slugify, scaffoldProject } from './scaffold';
import { AppStateSchema } from './state/schema';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'research-studio-scaffold-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('slugify', () => {
  it('lowercases_and_hyphenates', () => {
    expect(slugify('Acme Skincare!')).toBe('acme-skincare');
  });

  it('collapses_runs_of_separators', () => {
    expect(slugify('foo  ___   bar')).toBe('foo-bar');
  });

  it('trims_leading_and_trailing_separators', () => {
    expect(slugify('--hello--')).toBe('hello');
  });

  it('throws_when_result_is_empty', () => {
    expect(() => slugify('   ')).toThrow();
    expect(() => slugify('!!!')).toThrow();
  });
});

describe('scaffoldProject', () => {
  it('creates_folder_skeleton_with_required_files', async () => {
    const dir = await scaffoldProject({
      root,
      name: 'Acme Skincare',
      primaryQuestion: 'Should we acquire Acme?',
    });

    expect(path.basename(dir)).toBe('acme-skincare');
    for (const entry of [
      'CLAUDE.md',
      'inputs',
      'notes/llm-log.jsonl',
      'notes/questions.md',
      'notes/findings.md',
      'notes/pushbacks.md',
      'notes/open-questions.md',
      'sources',
      '.claude/settings.json',
      '.claude/app-state.json',
    ]) {
      const info = await stat(path.join(dir, entry));
      expect(info, `missing ${entry}`).toBeDefined();
    }
  });

  it('writes_app_state_matching_the_schema', async () => {
    const dir = await scaffoldProject({
      root,
      name: 'project',
      primaryQuestion: 'Why?',
    });
    const text = await readFile(path.join(dir, '.claude', 'app-state.json'), 'utf-8');
    const parsed = AppStateSchema.parse(JSON.parse(text));
    expect(parsed.primaryQuestion).toBe('Why?');
    expect(parsed.costs.runs).toEqual([]);
    expect(parsed.pushbacks).toEqual([]);
  });

  it('embeds_the_primary_question_in_CLAUDE_md', async () => {
    const dir = await scaffoldProject({
      root,
      name: 'project',
      primaryQuestion: 'Should we expand to Brazil?',
    });
    const text = await readFile(path.join(dir, 'CLAUDE.md'), 'utf-8');
    expect(text).toContain('Should we expand to Brazil?');
  });

  it('refuses_to_overwrite_an_existing_project', async () => {
    await scaffoldProject({ root, name: 'dup', primaryQuestion: 'q' });
    await expect(
      scaffoldProject({ root, name: 'dup', primaryQuestion: 'q' }),
    ).rejects.toThrow(/already exists/i);
  });
});
