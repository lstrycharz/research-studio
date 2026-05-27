import { useCallback, useEffect, useRef, useState } from 'react';
import type { TextDelta } from '@shared/types';

export type StreamStatus = 'idle' | 'streaming' | 'done' | 'error' | 'cancelled';

export interface UseSkillStream {
  text: string;
  status: StreamStatus;
  error: string | null;
  usage: { inputTokens: number; outputTokens: number } | null;
  elapsedMs: number;
  outputPath: string | null;
  run: (url: string, body?: unknown) => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

export function useSkillStream(): UseSkillStream {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ inputTokens: number; outputTokens: number } | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [outputPath, setOutputPath] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, []);

  const reset = useCallback(() => {
    setText('');
    setStatus('idle');
    setError(null);
    setUsage(null);
    setElapsedMs(0);
    setOutputPath(null);
  }, []);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const run = useCallback(async (url: string, body?: unknown) => {
    reset();
    setStatus('streaming');
    const controller = new AbortController();
    controllerRef.current = controller;

    const start = Date.now();
    tickRef.current = setInterval(() => setElapsedMs(Date.now() - start), 100);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error ?? `HTTP ${res.status}`);
      }
      setOutputPath(res.headers.get('x-output-path'));
      for await (const delta of readNdjson(res)) {
        if (delta.type === 'text') {
          setText((t) => t + delta.text);
        } else if (delta.type === 'usage') {
          setUsage({ inputTokens: delta.inputTokens, outputTokens: delta.outputTokens });
        } else if (delta.type === 'error') {
          setError(delta.message);
        }
      }
      setStatus('done');
    } catch (e) {
      if (controller.signal.aborted) {
        setStatus('cancelled');
      } else {
        setError(e instanceof Error ? e.message : String(e));
        setStatus('error');
      }
    } finally {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    }
  }, [reset]);

  return { text, status, error, usage, elapsedMs, outputPath, run, cancel, reset };
}

async function* readNdjson(res: Response): AsyncGenerator<TextDelta> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      try {
        yield JSON.parse(line) as TextDelta;
      } catch {
        /* ignore malformed lines */
      }
    }
  }
}
