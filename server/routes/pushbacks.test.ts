import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scaffoldProject } from '../scaffold';
import { createPushbacksRoutes } from './pushbacks';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'research-studio-pushbacks-'));
  await scaffoldProject({ root, name: 'demo', primaryQuestion: 'q' });
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('pushbacks routes', () => {
  it('starts_empty', async () => {
    const app = createPushbacksRoutes(root);
    const res = await app.request('/demo/pushbacks');
    expect(await res.json()).toEqual([]);
  });

  it('persists_to_app_state_and_appends_markdown', async () => {
    const app = createPushbacksRoutes(root);
    const post = await app.request('/demo/pushbacks', {
      method: 'POST',
      body: JSON.stringify({ findingId: 'Finding 2', reason: 'we already accounted for this' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(post.status).toBe(200);

    const get = await app.request('/demo/pushbacks');
    const list = (await get.json()) as { findingId: string; reason: string }[];
    expect(list).toHaveLength(1);
    expect(list[0].findingId).toBe('Finding 2');

    const md = await readFile(path.join(root, 'demo', 'notes', 'pushbacks.md'), 'utf-8');
    expect(md).toContain('Finding 2');
    expect(md).toContain('we already accounted for this');
  });

  it('rejects_missing_fields', async () => {
    const app = createPushbacksRoutes(root);
    const res = await app.request('/demo/pushbacks', {
      method: 'POST',
      body: JSON.stringify({ findingId: 'x' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });

  it('returns_404_for_unknown_project', async () => {
    const app = createPushbacksRoutes(root);
    const res = await app.request('/missing/pushbacks');
    expect(res.status).toBe(404);
  });
});
