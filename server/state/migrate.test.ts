import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CURRENT_VERSION, migrate, type Migration } from './migrate';

let dir: string;
let stateFile: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'research-studio-migrate-'));
  stateFile = path.join(dir, '.claude', 'app-state.json');
  await mkdir(path.dirname(stateFile), { recursive: true });
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('migrate', () => {
  it('is_noop_when_state_is_already_at_current_version', async () => {
    const state = { schemaVersion: CURRENT_VERSION, foo: 'bar' };
    await writeFile(stateFile, JSON.stringify(state));
    await migrate(stateFile, []);
    const after = JSON.parse(await readFile(stateFile, 'utf-8'));
    expect(after).toEqual(state);
  });

  it('runs_registered_migrations_in_order_until_current_version', async () => {
    const start = { schemaVersion: 0, items: ['a'] };
    await writeFile(stateFile, JSON.stringify(start));

    type ItemsState = { schemaVersion: number; items: string[] };
    const migrations: Migration[] = [
      {
        from: 0,
        to: 1,
        up: (s) => {
          const cur = s as ItemsState;
          return { ...cur, items: [...cur.items, 'b'] };
        },
      },
      {
        from: 1,
        to: 2,
        up: (s) => {
          const cur = s as ItemsState;
          return { ...cur, items: [...cur.items, 'c'] };
        },
      },
    ];

    await migrate(stateFile, migrations, /* targetVersion */ 2);
    const after = JSON.parse(await readFile(stateFile, 'utf-8'));
    expect(after.schemaVersion).toBe(2);
    expect(after.items).toEqual(['a', 'b', 'c']);
  });

  it('writes_a_backup_before_migrating', async () => {
    const start = { schemaVersion: 0, marker: 'pre' };
    await writeFile(stateFile, JSON.stringify(start));

    const migrations: Migration[] = [
      {
        from: 0,
        to: 1,
        up: (s: object) => ({ ...s, marker: 'post' }),
      },
    ];

    await migrate(stateFile, migrations, 1);
    const backup = JSON.parse(await readFile(`${stateFile}.bak`, 'utf-8'));
    expect(backup.marker).toBe('pre');
    const current = JSON.parse(await readFile(stateFile, 'utf-8'));
    expect(current.marker).toBe('post');
  });

  it('does_not_write_a_backup_when_no_migrations_run', async () => {
    const state = { schemaVersion: CURRENT_VERSION };
    await writeFile(stateFile, JSON.stringify(state));
    await migrate(stateFile, []);
    await expect(stat(`${stateFile}.bak`)).rejects.toThrow();
  });
});
