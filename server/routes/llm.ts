import { Hono } from 'hono';
import { z } from 'zod';
import type { LLMRegistry } from '../llm/types';
import type { TextDelta } from '@shared/types';

const PROVIDERS = ['anthropic', 'google', 'openrouter'] as const;

const StreamBody = z.object({
  provider: z.enum(PROVIDERS),
  model: z.string().min(1),
  system: z.string(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() }))
    .min(0),
  maxTokens: z.number().int().positive(),
});

export function createLLMRoutes(getRegistry: () => LLMRegistry): Hono {
  const app = new Hono();

  app.post('/stream', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = StreamBody.safeParse(raw);
    if (!parsed.success) {
      return c.json({ error: 'invalid_request', details: parsed.error.flatten() }, 400);
    }
    const { provider, model, system, messages, maxTokens } = parsed.data;
    const client = getRegistry()[provider];

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const encoder = new TextEncoder();
        const emit = (delta: TextDelta) => {
          controller.enqueue(encoder.encode(JSON.stringify(delta) + '\n'));
        };
        try {
          for await (const delta of client.stream({ model, system, messages, maxTokens })) {
            emit(delta);
          }
        } catch (err) {
          emit({ type: 'error', message: err instanceof Error ? err.message : String(err) });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: { 'content-type': 'application/x-ndjson; charset=utf-8' },
    });
  });

  return app;
}
