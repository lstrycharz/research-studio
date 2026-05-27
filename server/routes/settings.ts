import { Hono } from 'hono';
import type { SecretsStore } from '../secrets';

export function createSettingsRoutes(
  store: SecretsStore,
  onSaved?: () => void | Promise<void>,
): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json(await store.read()));

  app.put('/', async (c) => {
    const raw = await c.req.json().catch(() => null);
    if (raw === null) return c.json({ error: 'invalid_json' }, 400);
    try {
      await store.write(raw);
      if (onSaved) await onSaved();
      return c.json({ ok: true });
    } catch (err) {
      return c.json(
        { error: err instanceof Error ? err.message : 'unknown_error' },
        400,
      );
    }
  });

  return app;
}
