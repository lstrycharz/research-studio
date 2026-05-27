import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { writePlaceholderIndex } from './index-md';

let projectDir: string;

beforeEach(async () => {
  projectDir = await mkdtemp(path.join(tmpdir(), 'research-studio-index-'));
  await mkdir(path.join(projectDir, 'sources'), { recursive: true });
});

afterEach(async () => {
  await rm(projectDir, { recursive: true, force: true });
});

describe('writePlaceholderIndex', () => {
  it('lists_files_and_writes_index_md', async () => {
    await writeFile(path.join(projectDir, 'sources', 'a.md'), 'one\ntwo');
    await writeFile(path.join(projectDir, 'sources', 'b.csv'), 'col\n1\n2\n');
    const rows = await writePlaceholderIndex(projectDir);
    expect(rows.map((r) => r.filename)).toEqual(['a.md', 'b.csv']);

    const md = await readFile(path.join(projectDir, 'sources', 'index.md'), 'utf-8');
    expect(md).toContain('Sources index');
    expect(md).toContain('| a.md |');
    expect(md).toContain('| b.csv |');
  });

  it('excludes_index_md_itself', async () => {
    await writeFile(path.join(projectDir, 'sources', 'a.md'), 'x');
    await writeFile(path.join(projectDir, 'sources', 'index.md'), 'stale');
    const rows = await writePlaceholderIndex(projectDir);
    expect(rows.map((r) => r.filename)).toEqual(['a.md']);
  });
});
