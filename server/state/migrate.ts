import fs from 'node:fs/promises';

export const CURRENT_VERSION = 1;

export interface Migration {
  from: number;
  to: number;
  up: (state: object) => object;
}

// Registered migrations. Empty at v1 — the runner is the point.
export const MIGRATIONS: Migration[] = [];

/**
 * Migrate the state file in-place. Writes `<path>.bak` before mutating.
 * Throws if a step is missing for the current version.
 */
export async function migrate(
  filePath: string,
  migrations: Migration[] = MIGRATIONS,
  targetVersion: number = CURRENT_VERSION,
): Promise<void> {
  const raw = await fs.readFile(filePath, 'utf-8');
  const state = JSON.parse(raw) as { schemaVersion?: number };

  let version = state.schemaVersion ?? 0;
  if (version === targetVersion) return;

  // Backup once, before the first mutation.
  await fs.writeFile(`${filePath}.bak`, raw);

  let current: object = state;
  while (version < targetVersion) {
    const step = migrations.find((m) => m.from === version);
    if (!step) {
      throw new Error(`No migration registered from schemaVersion ${version}`);
    }
    current = { ...step.up(current), schemaVersion: step.to };
    version = step.to;
  }

  await fs.writeFile(filePath, JSON.stringify(current, null, 2));
}
