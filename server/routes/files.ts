import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';

const ALLOWED_PREFIXES = ['notes/', 'sources/', 'CLAUDE.md'];

/**
 * Project-scoped read/write of small text files. Path is sandboxed inside
 * the project directory and must start with one of the allowlisted
 * prefixes (notes/, sources/, or be CLAUDE.md itself). Returns 403 for
 * anything outside.
 */
export function createFilesRoutes(projectsRoot: string): Hono {
  const app = new Hono();

  app.get('/:slug/file', async (c) => {
    const slug = c.req.param('slug');
    const rel = c.req.query('path') ?? '';
    if (!slug || !isAllowed(rel)) return c.json({ error: 'forbidden' }, 403);
    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      const file = resolveInsideProject(dir, rel);
      const text = await fs.readFile(file, 'utf-8');
      return c.json({ path: rel, content: text });
    } catch (err) {
      const code = isNotFound(err) ? 404 : 400;
      return c.json({ error: errorMessage(err) }, code);
    }
  });

  app.put('/:slug/file', async (c) => {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'missing_slug' }, 400);
    const body = await c.req.json().catch(() => null);
    const rel = body?.path as string | undefined;
    const content = body?.content as string | undefined;
    if (!rel || typeof content !== 'string' || !isAllowed(rel)) {
      return c.json({ error: 'forbidden' }, 403);
    }
    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      const file = resolveInsideProject(dir, rel);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, content, 'utf-8');
      return c.json({ ok: true });
    } catch (err) {
      return c.json({ error: errorMessage(err) }, 400);
    }
  });

  app.get('/:slug/notes', async (c) => {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'missing_slug' }, 400);
    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      const notesDir = path.join(dir, 'notes');
      const entries = (await fs.readdir(notesDir)).filter((e) => e.endsWith('.md'));
      const files = await Promise.all(
        entries.map(async (e) => {
          const info = await fs.stat(path.join(notesDir, e));
          return { name: e, path: `notes/${e}`, size: info.size, mtime: info.mtime.toISOString() };
        }),
      );
      files.sort((a, b) => b.mtime.localeCompare(a.mtime));
      return c.json(files);
    } catch (err) {
      return c.json({ error: errorMessage(err) }, isNotFound(err) ? 404 : 400);
    }
  });

  return app;
}

function isAllowed(rel: string): boolean {
  return ALLOWED_PREFIXES.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));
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

function resolveInsideProject(projectDir: string, rel: string): string {
  const full = path.resolve(projectDir, rel);
  const r = path.relative(projectDir, full);
  if (r.startsWith('..') || path.isAbsolute(r)) {
    throw new Error('path_escapes_project');
  }
  return full;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'unknown_error';
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
}
