import fs from 'node:fs/promises';
import path from 'node:path';
import url from 'node:url';

const RESOURCES_DIR = path.resolve(
  path.dirname(url.fileURLToPath(import.meta.url)),
  '..',
  '..',
  'resources',
);

/**
 * Read a file from the resources/ directory (symlinked to a local clone of
 * claude-project-setup). Returns null if the file doesn't exist — callers
 * fall back to built-in defaults so the app works without the harness
 * checked out.
 */
export async function readResource(relativePath: string): Promise<string | null> {
  const full = path.join(RESOURCES_DIR, relativePath);
  const rel = path.relative(RESOURCES_DIR, full);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  try {
    return await fs.readFile(full, 'utf-8');
  } catch {
    return null;
  }
}
