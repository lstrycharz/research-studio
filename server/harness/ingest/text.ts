import path from 'node:path';
import type { ConvertedFile } from './types';

export async function ingestText(originalName: string, input: Buffer): Promise<ConvertedFile[]> {
  const base = path.basename(originalName, path.extname(originalName));
  return [{ filename: `${base}.md`, content: input }];
}
