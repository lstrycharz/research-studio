import { Hono } from 'hono';
import { createLLMRoutes } from './routes/llm';
import { buildRegistry, readKeysFromEnv } from './llm/registry';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ status: 'ok' }));

const registry = buildRegistry(readKeysFromEnv());
app.route('/api/llm', createLLMRoutes(registry));

export default app;
