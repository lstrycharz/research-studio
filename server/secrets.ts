import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { isDegenerate } from './llm/router';

const PROVIDERS = ['anthropic', 'google', 'openrouter'] as const;

const RoleConfigSchema = z.object({
  provider: z.enum(PROVIDERS),
  model: z.string().min(1),
});

export const SettingsSchema = z.object({
  keys: z
    .object({
      anthropic: z.string().min(1).optional(),
      google: z.string().min(1).optional(),
      openrouter: z.string().min(1).optional(),
    })
    .default({}),
  roles: z
    .object({
      thinker: RoleConfigSchema,
      critic: RoleConfigSchema,
    })
    .optional(),
});

export type Settings = z.infer<typeof SettingsSchema>;

export interface SecretsStore {
  read(): Promise<Settings>;
  write(s: Settings): Promise<void>;
}

export function createSecretsStore(filePath: string): SecretsStore {
  return {
    async read() {
      try {
        const text = await fs.readFile(filePath, 'utf-8');
        return SettingsSchema.parse(JSON.parse(text));
      } catch (err) {
        if (isNodeError(err) && err.code === 'ENOENT') return { keys: {} };
        throw err;
      }
    },

    async write(input) {
      const parsed = SettingsSchema.parse(input);
      if (parsed.roles && isDegenerate(parsed.roles)) {
        throw new Error(
          'Thinker and Critic cannot use the same provider and model — diversity is load-bearing.',
        );
      }
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, JSON.stringify(parsed, null, 2), { mode: 0o600 });
      await fs.chmod(filePath, 0o600);
    },
  };
}

function isNodeError(e: unknown): e is NodeJS.ErrnoException {
  return e instanceof Error && 'code' in e;
}

export const defaultSecretsPath = path.join(
  os.homedir(),
  '.config',
  'claude-research-studio',
  'secrets.json',
);

export const defaultSecretsStore = createSecretsStore(defaultSecretsPath);
