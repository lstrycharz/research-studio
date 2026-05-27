import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createProjectsRoutes } from './projects';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'research-studio-projects-route-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('projects routes', () => {
  it('returns_empty_list_when_no_projects_exist', async () => {
    const app = createProjectsRoutes(root);
    const res = await app.request('/');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  it('creates_a_project_and_lists_it', async () => {
    const app = createProjectsRoutes(root);
    const create = await app.request('/', {
      method: 'POST',
      body: JSON.stringify({ name: 'Acme Skincare', primaryQuestion: 'Should we acquire?' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(create.status).toBe(200);
    const created = (await create.json()) as { slug: string; primaryQuestion: string };
    expect(created.slug).toBe('acme-skincare');
    expect(created.primaryQuestion).toBe('Should we acquire?');

    const list = await app.request('/');
    const items = (await list.json()) as { slug: string }[];
    expect(items.map((p) => p.slug)).toEqual(['acme-skincare']);
  });

  it('rejects_duplicate_name', async () => {
    const app = createProjectsRoutes(root);
    await app.request('/', {
      method: 'POST',
      body: JSON.stringify({ name: 'Dup', primaryQuestion: 'q' }),
      headers: { 'content-type': 'application/json' },
    });
    const second = await app.request('/', {
      method: 'POST',
      body: JSON.stringify({ name: 'Dup', primaryQuestion: 'q' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(second.status).toBe(400);
  });

  it('rejects_invalid_name', async () => {
    const app = createProjectsRoutes(root);
    const res = await app.request('/', {
      method: 'POST',
      body: JSON.stringify({ name: '!!!', primaryQuestion: 'q' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });

  it('rejects_missing_primary_question', async () => {
    const app = createProjectsRoutes(root);
    const res = await app.request('/', {
      method: 'POST',
      body: JSON.stringify({ name: 'ok' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });

  it('skips_directories_without_app_state', async () => {
    const app = createProjectsRoutes(root);
    await mkdir(path.join(root, 'stray'), { recursive: true });
    const list = await app.request('/');
    expect(await list.json()).toEqual([]);
  });
});
