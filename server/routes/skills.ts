import { Hono, type Context } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { buildIntakePrompt } from '../harness/skills/intake';
import { buildBrainstormPrompt } from '../harness/skills/brainstorm';
import { buildCriticPrompt } from '../harness/skills/critique';
import { buildSynthesizePrompt } from '../harness/skills/synthesize';
import { runSkill, type SkillName } from '../harness/run';
import { AppStateSchema } from '../state/schema';
import { readCostSummary } from '../state/costs';
import { slugify } from '../scaffold';
import type { LLMRegistry } from '../llm/types';
import type { Role, RoleAssignments, TextDelta } from '@shared/types';
import type { BuiltPrompt } from '../harness/skills/types';
import type { SecretsStore } from '../secrets';

const MAX_TOKENS_PER_SKILL: Record<SkillName, number> = {
  intake: 4096,
  brainstorm: 8192,
  critique: 8192,
  synthesize: 8192,
};

const BrainstormBody = z.object({ subQuestion: z.string().min(1) });
const CritiqueBody = z.object({
  question: z.string().min(1),
  draftPath: z.string().min(1),
});
const SynthesizeBody = z.object({
  question: z.string().min(1),
  draftPath: z.string().min(1),
  critiquePath: z.string().min(1),
});

export function createSkillsRoutes(
  projectsRoot: string,
  getRegistry: () => LLMRegistry,
  secretsStore: SecretsStore,
): Hono {
  const app = new Hono();

  app.get('/:slug/costs', async (c) => {
    const slug = c.req.param('slug');
    try {
      const dir = await resolveProjectDir(projectsRoot, slug);
      return c.json(await readCostSummary(dir));
    } catch (err) {
      return c.json({ error: errorMessage(err) }, isNotFound(err) ? 404 : 400);
    }
  });

  app.post('/:slug/skills/intake', async (c) => {
    return runHttpSkill(c, 'intake', 'thinker', projectsRoot, getRegistry, secretsStore, async (dir) => {
      const prompt = await buildIntakePrompt({ projectDir: dir });
      return { prompt, outputPath: path.join(dir, 'sources', 'index.md') };
    });
  });

  app.post('/:slug/skills/brainstorm', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = BrainstormBody.safeParse(raw);
    if (!parsed.success) return c.json({ error: 'invalid_request' }, 400);

    return runHttpSkill(c, 'brainstorm', 'thinker', projectsRoot, getRegistry, secretsStore, async (dir) => {
      const state = await readAppState(dir);
      const prompt = await buildBrainstormPrompt({
        projectDir: dir,
        primaryQuestion: state.primaryQuestion,
        subQuestion: parsed.data.subQuestion,
      });
      const file = `brainstorm-${slugify(parsed.data.subQuestion).slice(0, 60)}.md`;
      return { prompt, outputPath: path.join(dir, 'notes', file) };
    });
  });

  app.post('/:slug/skills/critique', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = CritiqueBody.safeParse(raw);
    if (!parsed.success) return c.json({ error: 'invalid_request' }, 400);

    return runHttpSkill(c, 'critique', 'critic', projectsRoot, getRegistry, secretsStore, async (dir) => {
      // ⚠️ Critic isolation: pass ONLY question, draftPath, sourceIndexPath.
      // Never spread the project state object into this call — see
      // server/harness/skills/critique.ts header comment.
      const sourceIndexPath = path.join(dir, 'sources', 'index.md');
      const draftFull = resolveInsideProject(dir, parsed.data.draftPath);
      const prompt = await buildCriticPrompt({
        question: parsed.data.question,
        draftPath: draftFull,
        sourceIndexPath,
      });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      return { prompt, outputPath: path.join(dir, 'notes', `critique-${stamp}.md`) };
    });
  });

  app.post('/:slug/skills/synthesize', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = SynthesizeBody.safeParse(raw);
    if (!parsed.success) return c.json({ error: 'invalid_request' }, 400);

    return runHttpSkill(c, 'synthesize', 'thinker', projectsRoot, getRegistry, secretsStore, async (dir) => {
      const prompt = await buildSynthesizePrompt({
        question: parsed.data.question,
        draftPath: resolveInsideProject(dir, parsed.data.draftPath),
        critiquePath: resolveInsideProject(dir, parsed.data.critiquePath),
      });
      return { prompt, outputPath: path.join(dir, 'notes', 'findings.md') };
    });
  });

  return app;
}

interface SkillContext {
  prompt: BuiltPrompt;
  outputPath: string;
}

async function runHttpSkill(
  c: Context,
  skill: SkillName,
  role: Role,
  projectsRoot: string,
  getRegistry: () => LLMRegistry,
  secretsStore: SecretsStore,
  build: (projectDir: string) => Promise<SkillContext>,
): Promise<Response> {
  const slug = c.req.param('slug');
  if (!slug) return c.json({ error: 'missing_slug' }, 400);

  let dir: string;
  try {
    dir = await resolveProjectDir(projectsRoot, slug);
  } catch (err) {
    return c.json({ error: errorMessage(err) }, 404);
  }

  const settings = await secretsStore.read();
  const roles: RoleAssignments | undefined = settings.roles;
  if (!roles) {
    return c.json(
      { error: 'roles_unconfigured', message: 'Set Thinker and Critic in /settings first.' },
      400,
    );
  }
  const roleCfg = roles[role];
  const registry = getRegistry();
  const client = registry[roleCfg.provider];

  let context: SkillContext;
  try {
    context = await build(dir);
  } catch (err) {
    return c.json({ error: errorMessage(err) }, 400);
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const emit = (delta: TextDelta) =>
        controller.enqueue(encoder.encode(JSON.stringify(delta) + '\n'));
      try {
        for await (const delta of runSkill({
          projectDir: dir,
          skill,
          role,
          client,
          providerId: roleCfg.provider,
          model: roleCfg.model,
          prompt: context.prompt,
          maxTokens: MAX_TOKENS_PER_SKILL[skill],
          outputPath: context.outputPath,
        })) {
          emit(delta);
        }
      } catch (err) {
        emit({ type: 'error', message: errorMessage(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'x-output-path': path.relative(dir, context.outputPath),
    },
  });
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

function resolveInsideProject(projectDir: string, relativePath: string): string {
  const full = path.resolve(projectDir, relativePath);
  const rel = path.relative(projectDir, full);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path "${relativePath}" escapes project directory`);
  }
  return full;
}

async function readAppState(projectDir: string) {
  const file = path.join(projectDir, '.claude', 'app-state.json');
  return AppStateSchema.parse(JSON.parse(await fs.readFile(file, 'utf-8')));
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'unknown_error';
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
}
