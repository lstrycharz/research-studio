import { Hono } from 'hono';
import type { LLMRegistry } from '../llm/types';
import type { Model, ProviderId } from '@shared/types';

const PROVIDERS: ProviderId[] = ['anthropic', 'google', 'openrouter'];

export function createModelsRoutes(getRegistry: () => LLMRegistry): Hono {
  const app = new Hono();
  app.get('/', async (c) => {
    const reg = getRegistry();
    const entries = await Promise.all(
      PROVIDERS.map(async (id): Promise<[ProviderId, Model[]]> => [id, await reg[id].listModels()]),
    );
    return c.json(Object.fromEntries(entries) as Record<ProviderId, Model[]>);
  });
  return app;
}
