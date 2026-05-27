import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ingestFile } from '../harness/ingest/router';
import { writePlaceholderIndex } from '../harness/ingest/index-md';
import type { SourceIndexRow } from '../harness/ingest/index-md';
import type { IngestedSource } from '../harness/ingest/types';

export interface SourcesListing {
  sources: SourceIndexRow[];
  totalChars: number;
  estTokens: number;
}

export function createSourcesRoutes(projectsRoot: string): Hono {
  const app = new Hono();

  app.get('/:slug/sources', async (c) => {
    const slug = c.req.param('slug');
    try {
      const projectDir = await resolveProjectDir(projectsRoot, slug);
      const listing = await listSources(projectDir);
      return c.json(listing);
    } catch (err) {
      return c.json({ error: errorMessage(err) }, isNotFound(err) ? 404 : 400);
    }
  });

  app.post('/:slug/sources', async (c) => {
    const slug = c.req.param('slug');
    let projectDir: string;
    try {
      projectDir = await resolveProjectDir(projectsRoot, slug);
    } catch (err) {
      return c.json({ error: errorMessage(err) }, 404);
    }

    const body = await c.req.parseBody({ all: true }).catch(() => null);
    if (!body) return c.json({ error: 'invalid_multipart' }, 400);

    const files = collectFiles(body);
    if (files.length === 0) return c.json({ error: 'no_files' }, 400);

    const ingested: IngestedSource[] = [];
    const errors: { filename: string; error: string }[] = [];
    for (const file of files) {
      const buf = Buffer.from(await file.arrayBuffer());
      try {
        const out = await ingestFile(projectDir, file.name, buf);
        ingested.push(...out);
      } catch (err) {
        errors.push({ filename: file.name, error: errorMessage(err) });
      }
    }

    await writePlaceholderIndex(projectDir);
    const listing = await listSources(projectDir);
    return c.json({ ingested, errors, listing });
  });

  return app;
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

async function listSources(projectDir: string): Promise<SourcesListing> {
  const sourcesDir = path.join(projectDir, 'sources');
  let entries: string[];
  try {
    entries = await fs.readdir(sourcesDir);
  } catch (err) {
    if (isNotFound(err)) return { sources: [], totalChars: 0, estTokens: 0 };
    throw err;
  }

  const sources: SourceIndexRow[] = [];
  let totalChars = 0;
  for (const entry of entries) {
    if (entry === 'index.md') continue;
    const full = path.join(sourcesDir, entry);
    const info = await fs.stat(full);
    if (!info.isFile()) continue;
    const text = (await fs.readFile(full)).toString('utf-8');
    sources.push({ filename: entry, size: info.size, lineCount: text.split('\n').length });
    totalChars += text.length;
  }
  sources.sort((a, b) => a.filename.localeCompare(b.filename));
  return { sources, totalChars, estTokens: Math.ceil(totalChars / 4) };
}

function collectFiles(body: Record<string, string | File | (string | File)[]>): File[] {
  const out: File[] = [];
  for (const value of Object.values(body)) {
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) {
      if (item instanceof File) out.push(item);
    }
  }
  return out;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'unknown_error';
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
}
