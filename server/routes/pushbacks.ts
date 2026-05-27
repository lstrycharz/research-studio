import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { AppStateSchema } from '../state/schema';

const PostBody = z.object({
  findingId: z.string().min(1),
  reason: z.string().min(1),
});

export function createPushbacksRoutes(projectsRoot: string): Hono {
  const app = new Hono();

  app.get('/:slug/pushbacks', async (c) => {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'missing_slug' }, 400);
    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      const state = await readState(dir);
      return c.json(state.pushbacks);
    } catch (err) {
      return c.json({ error: errorMessage(err) }, isNotFound(err) ? 404 : 400);
    }
  });

  app.post('/:slug/pushbacks', async (c) => {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'missing_slug' }, 400);
    const raw = await c.req.json().catch(() => null);
    const parsed = PostBody.safeParse(raw);
    if (!parsed.success) return c.json({ error: 'invalid_request' }, 400);

    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      const state = await readState(dir);
      const entry = {
        timestamp: new Date().toISOString(),
        findingId: parsed.data.findingId,
        reason: parsed.data.reason,
      };
      state.pushbacks.push(entry);
      await writeState(dir, state);
      await appendPushbackMd(dir, entry);
      return c.json(entry);
    } catch (err) {
      return c.json({ error: errorMessage(err) }, 400);
    }
  });

  return app;
}

async function readState(projectDir: string) {
  const file = path.join(projectDir, '.claude', 'app-state.json');
  return AppStateSchema.parse(JSON.parse(await fs.readFile(file, 'utf-8')));
}

async function writeState(projectDir: string, state: unknown) {
  const file = path.join(projectDir, '.claude', 'app-state.json');
  await fs.writeFile(file, JSON.stringify(state, null, 2));
}

async function appendPushbackMd(
  projectDir: string,
  entry: { timestamp: string; findingId: string; reason: string },
) {
  const file = path.join(projectDir, 'notes', 'pushbacks.md');
  const line = `\n## ${entry.findingId}\n_(${entry.timestamp})_\n\n${entry.reason}\n`;
  await fs.appendFile(file, line, 'utf-8');
}

async function resolveProjectDir(root: string, slug: string): Promise<string> {
  const dir = path.join(root, slug);
  const rel = path.relative(root, dir);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel === '') {
    throw new Error('invalid_slug');
  }
  await fs.stat(dir);
  return dir;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'unknown_error';
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
}
