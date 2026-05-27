import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { scaffoldProject } from '../scaffold';
import { AppStateSchema } from '../state/schema';

const CreateBody = z.object({
  name: z.string().min(1),
  primaryQuestion: z.string().min(1),
});

export interface ProjectSummary {
  slug: string;
  primaryQuestion: string;
  createdAt: string;
}

export function createProjectsRoutes(projectsRoot: string): Hono {
  const app = new Hono();

  app.get('/', async (c) => {
    const list = await listProjects(projectsRoot);
    return c.json(list);
  });

  app.post('/', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = CreateBody.safeParse(raw);
    if (!parsed.success) {
      return c.json({ error: 'invalid_request', details: parsed.error.flatten() }, 400);
    }
    try {
      const dir = await scaffoldProject({
        root: projectsRoot,
        name: parsed.data.name,
        primaryQuestion: parsed.data.primaryQuestion,
      });
      const summary = await readSummary(dir);
      return c.json(summary);
    } catch (err) {
      return c.json({ error: err instanceof Error ? err.message : 'unknown_error' }, 400);
    }
  });

  return app;
}

async function listProjects(root: string): Promise<ProjectSummary[]> {
  let entries: string[];
  try {
    entries = await fs.readdir(root);
  } catch (err) {
    if (isNotFound(err)) return [];
    throw err;
  }

  const summaries: ProjectSummary[] = [];
  for (const slug of entries) {
    const dir = path.join(root, slug);
    const info = await fs.stat(dir).catch(() => null);
    if (!info?.isDirectory()) continue;
    const summary = await readSummary(dir).catch(() => null);
    if (summary) summaries.push(summary);
  }

  summaries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return summaries;
}

async function readSummary(dir: string): Promise<ProjectSummary> {
  const text = await fs.readFile(path.join(dir, '.claude', 'app-state.json'), 'utf-8');
  const state = AppStateSchema.parse(JSON.parse(text));
  return {
    slug: path.basename(dir),
    primaryQuestion: state.primaryQuestion,
    createdAt: state.createdAt,
  };
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
}
