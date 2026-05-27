import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSecretsStore } from '../secrets';
import { createSettingsRoutes } from './settings';

let dir: string;
let storePath: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'research-studio-settings-route-'));
  storePath = path.join(dir, 'secrets.json');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const VALID = {
  keys: { anthropic: 'sk-A', google: 'AIza-G' },
  roles: {
    thinker: { provider: 'google', model: 'gemini-2.5-pro' },
    critic: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
  },
};

describe('settings routes', () => {
  it('returns_empty_settings_when_unconfigured', async () => {
    const app = createSettingsRoutes(createSecretsStore(storePath));
    const res = await app.request('/');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ keys: {} });
  });

  it('round_trips_settings_via_put_then_get', async () => {
    const app = createSettingsRoutes(createSecretsStore(storePath));
    const put = await app.request('/', {
      method: 'PUT',
      body: JSON.stringify(VALID),
      headers: { 'content-type': 'application/json' },
    });
    expect(put.status).toBe(200);

    const get = await app.request('/');
    expect(await get.json()).toEqual(VALID);
  });

  it('returns_400_when_roles_share_provider_and_model', async () => {
    const app = createSettingsRoutes(createSecretsStore(storePath));
    const degenerate = {
      keys: {},
      roles: {
        thinker: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
        critic: { provider: 'anthropic', model: 'claude-opus-4-5-20250929' },
      },
    };
    const res = await app.request('/', {
      method: 'PUT',
      body: JSON.stringify(degenerate),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/same provider and model/i);
  });

  it('returns_400_on_invalid_shape', async () => {
    const app = createSettingsRoutes(createSecretsStore(storePath));
    const res = await app.request('/', {
      method: 'PUT',
      body: JSON.stringify({ keys: 'not-an-object' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
  });
});
