import path from 'node:path';
import mammoth from 'mammoth';
import type { ConvertedFile } from './types';

// mammoth's TS declarations omit convertToMarkdown but it exists at runtime.
interface MammothWithMarkdown {
  convertToMarkdown: (input: { buffer: Buffer }) => Promise<{ value: string }>;
}

export async function ingestDocx(originalName: string, input: Buffer): Promise<ConvertedFile[]> {
  const m = mammoth as unknown as MammothWithMarkdown;
  const result = await m.convertToMarkdown({ buffer: input });
  const base = path.basename(originalName, path.extname(originalName));
  return [{ filename: `${base}.md`, content: Buffer.from(result.value, 'utf-8') }];
}
