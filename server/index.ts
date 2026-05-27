import { Hono } from 'hono';
import { createLLMRoutes } from './routes/llm';
import { createSettingsRoutes } from './routes/settings';
import { createModelsRoutes } from './routes/models';
import { buildRegistry } from './llm/registry';
import { defaultSecretsStore } from './secrets';
import type { LLMRegistry } from './llm/types';

let liveRegistry: LLMRegistry = buildRegistry({});

async function refreshRegistry(): Promise<void> {
  const s = await defaultSecretsStore.read();
  liveRegistry = buildRegistry(s.keys);
}

// Initial load on boot. Errors are non-fatal — registry stays empty until /settings saves.
refreshRegistry().catch(() => {});

export const app = new Hono();

app.get('/api/health', (c) => c.json({ status: 'ok' }));
app.route('/api/llm', createLLMRoutes(() => liveRegistry));
app.route('/api/models', createModelsRoutes(() => liveRegistry));
app.route('/api/settings', createSettingsRoutes(defaultSecretsStore, refreshRegistry));

export default app;
