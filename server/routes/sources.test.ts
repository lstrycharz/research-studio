import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scaffoldProject } from '../scaffold';
import { createSourcesRoutes } from './sources';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'research-studio-sources-route-'));
  await scaffoldProject({ root, name: 'demo', primaryQuestion: 'q' });
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function multipart(files: { name: string; content: string }[]): FormData {
  const form = new FormData();
  for (const f of files) {
    form.append('file', new File([f.content], f.name));
  }
  return form;
}

describe('sources routes', () => {
  it('returns_empty_listing_for_a_new_project', async () => {
    const app = createSourcesRoutes(root);
    const res = await app.request('/demo/sources');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sources: [], totalChars: 0, estTokens: 0 });
  });

  it('ingests_a_txt_file_and_lists_it', async () => {
    const app = createSourcesRoutes(root);
    const upload = await app.request('/demo/sources', {
      method: 'POST',
      body: multipart([{ name: 'note.txt', content: 'hello world' }]),
    });
    expect(upload.status).toBe(200);
    const body = (await upload.json()) as {
      ingested: { outputName: string }[];
      errors: unknown[];
    };
    expect(body.ingested[0].outputName).toBe('note.md');
    expect(body.errors).toEqual([]);

    const written = await readFile(path.join(root, 'demo', 'sources', 'note.md'), 'utf-8');
    expect(written).toBe('hello world');

    const get = await app.request('/demo/sources');
    const listing = (await get.json()) as { sources: { filename: string }[]; totalChars: number };
    expect(listing.sources[0].filename).toBe('note.md');
    expect(listing.totalChars).toBe(11);
  });

  it('captures_per_file_errors_without_failing_the_whole_upload', async () => {
    const app = createSourcesRoutes(root);
    const res = await app.request('/demo/sources', {
      method: 'POST',
      body: multipart([
        { name: 'good.txt', content: 'ok' },
        { name: 'bad.png', content: 'binary' },
      ]),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ingested: { outputName: string }[];
      errors: { filename: string }[];
    };
    expect(body.ingested.map((i) => i.outputName)).toEqual(['good.md']);
    expect(body.errors.map((e) => e.filename)).toEqual(['bad.png']);
  });

  it('returns_404_for_unknown_project', async () => {
    const app = createSourcesRoutes(root);
    const res = await app.request('/missing/sources');
    expect(res.status).toBe(404);
  });
});
