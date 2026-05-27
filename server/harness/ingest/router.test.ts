import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, mkdir, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ingestFile } from './router';

let projectDir: string;

beforeEach(async () => {
  projectDir = await mkdtemp(path.join(tmpdir(), 'research-studio-ingest-'));
  await mkdir(path.join(projectDir, 'sources'), { recursive: true });
});

afterEach(async () => {
  await rm(projectDir, { recursive: true, force: true });
});

describe('ingestFile', () => {
  it('writes_a_txt_file_into_sources_as_markdown', async () => {
    const result = await ingestFile(projectDir, 'note.txt', Buffer.from('hello'));
    expect(result).toHaveLength(1);
    expect(result[0].outputName).toBe('note.md');
    const written = await readFile(path.join(projectDir, 'sources', 'note.md'), 'utf-8');
    expect(written).toBe('hello');
  });

  it('preserves_md_extension_for_md_input', async () => {
    const result = await ingestFile(projectDir, 'note.md', Buffer.from('# title'));
    expect(result[0].outputName).toBe('note.md');
  });

  it('writes_passthrough_csv_and_summary', async () => {
    const csv = 'a,b\n1,2\n';
    const result = await ingestFile(projectDir, 'data.csv', Buffer.from(csv));
    expect(result.map((r) => r.outputName)).toEqual(['data.csv', 'data.summary.md']);
    const dir = await readdir(path.join(projectDir, 'sources'));
    expect(dir).toContain('data.csv');
    expect(dir).toContain('data.summary.md');
  });

  it('rejects_unsupported_extensions', async () => {
    await expect(
      ingestFile(projectDir, 'image.png', Buffer.from('')),
    ).rejects.toThrow(/unsupported/i);
  });

  it('reports_size_and_line_count_per_output', async () => {
    const text = 'line1\nline2\nline3';
    const result = await ingestFile(projectDir, 'note.txt', Buffer.from(text));
    expect(result[0].size).toBe(text.length);
    expect(result[0].lineCount).toBe(3);
  });
});
