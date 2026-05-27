import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, stat, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSecretsStore } from './secrets';
import type { Settings } from './secrets';

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'research-studio-secrets-'));
  file = path.join(dir, 'nested', 'secrets.json');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const VALID: Settings = {
  keys: { anthropic: 'sk-A', google: 'AIza-G', openrouter: 'sk-or-O' },
  roles: {
    thinker: { provider: 'google', model: 'gemini-2.5-pro' },
    critic: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
  },
};

describe('SecretsStore', () => {
  it('returns_empty_settings_when_file_does_not_exist', async () => {
    const store = createSecretsStore(file);
    const s = await store.read();
    expect(s).toEqual({ keys: {} });
  });

  it('round_trips_valid_settings', async () => {
    const store = createSecretsStore(file);
    await store.write(VALID);
    const s = await store.read();
    expect(s).toEqual(VALID);
  });

  it('writes_file_with_mode_0600', async () => {
    const store = createSecretsStore(file);
    await store.write(VALID);
    const info = await stat(file);
    expect(info.mode & 0o777).toBe(0o600);
  });

  it('creates_parent_directory_if_missing', async () => {
    const store = createSecretsStore(file);
    await store.write(VALID);
    const text = await readFile(file, 'utf-8');
    expect(JSON.parse(text)).toEqual(VALID);
  });

  it('rejects_write_when_roles_share_provider_and_model', async () => {
    const store = createSecretsStore(file);
    const degenerate: Settings = {
      keys: {},
      roles: {
        thinker: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
        critic: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
      },
    };
    await expect(store.write(degenerate)).rejects.toThrow(/same provider and model/i);
  });

  it('rejects_write_with_unknown_provider', async () => {
    const store = createSecretsStore(file);
    const bad = {
      keys: {},
      roles: {
        thinker: { provider: 'pigeon', model: 'x' },
        critic: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
      },
    } as unknown as Settings;
    await expect(store.write(bad)).rejects.toThrow();
  });
});
