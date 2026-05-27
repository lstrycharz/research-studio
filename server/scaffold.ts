import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { emptyAppState } from './state/schema';

export const defaultProjectsRoot = path.join(os.homedir(), 'Documents', 'Claude Research');

export interface ScaffoldOpts {
  root: string;
  name: string;
  primaryQuestion: string;
  now?: Date;
}

export function slugify(input: string): string {
  const result = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!result) throw new Error(`Cannot slugify "${input}" — no alphanumeric characters`);
  return result;
}

export async function scaffoldProject(opts: ScaffoldOpts): Promise<string> {
  const slug = slugify(opts.name);
  const dir = path.join(opts.root, slug);

  if (await exists(dir)) {
    throw new Error(`Project "${slug}" already exists at ${dir}`);
  }

  await fs.mkdir(path.join(dir, 'inputs'), { recursive: true });
  await fs.mkdir(path.join(dir, 'notes'), { recursive: true });
  await fs.mkdir(path.join(dir, 'sources'), { recursive: true });
  await fs.mkdir(path.join(dir, '.claude'), { recursive: true });

  await fs.writeFile(path.join(dir, 'CLAUDE.md'), claudeMd(opts.primaryQuestion, slug));
  await fs.writeFile(path.join(dir, 'notes', 'llm-log.jsonl'), '');
  await fs.writeFile(path.join(dir, 'notes', 'questions.md'), '');
  await fs.writeFile(path.join(dir, 'notes', 'findings.md'), '');
  await fs.writeFile(path.join(dir, 'notes', 'pushbacks.md'), '');
  await fs.writeFile(path.join(dir, 'notes', 'open-questions.md'), '');

  await fs.writeFile(
    path.join(dir, '.claude', 'settings.json'),
    JSON.stringify({ project: slug }, null, 2),
  );
  await fs.writeFile(
    path.join(dir, '.claude', 'app-state.json'),
    JSON.stringify(emptyAppState(opts.primaryQuestion, opts.now), null, 2),
  );

  return dir;
}

function claudeMd(primaryQuestion: string, slug: string): string {
  return `# ${slug}

## Primary Question

${primaryQuestion}

## Sub-questions

_See \`notes/questions.md\` once derived._

## Findings

_See \`notes/findings.md\`._
`;
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}
