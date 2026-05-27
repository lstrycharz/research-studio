import fs from 'node:fs/promises';
import path from 'node:path';
import { ingestText } from './text';
import { ingestCsv } from './csv';
import { ingestPdf } from './pdf';
import { ingestDocx } from './docx';
import type { Converter, IngestedSource } from './types';

const CONVERTERS: Record<string, Converter> = {
  '.pdf': ingestPdf,
  '.docx': ingestDocx,
  '.csv': ingestCsv,
  '.md': ingestText,
  '.txt': ingestText,
};

export function supportedExtensions(): string[] {
  return Object.keys(CONVERTERS);
}

export async function ingestFile(
  projectDir: string,
  originalName: string,
  input: Buffer,
  converters: Record<string, Converter> = CONVERTERS,
): Promise<IngestedSource[]> {
  const ext = path.extname(originalName).toLowerCase();
  const converter = converters[ext];
  if (!converter) throw new Error(`Unsupported file type: ${ext || '(none)'}`);

  const sourcesDir = path.join(projectDir, 'sources');
  await fs.mkdir(sourcesDir, { recursive: true });

  const files = await converter(originalName, input);
  const results: IngestedSource[] = [];
  for (const f of files) {
    const outAbs = path.join(sourcesDir, f.filename);
    await fs.writeFile(outAbs, f.content);
    const text = f.content.toString('utf-8');
    results.push({
      originalName,
      outputName: f.filename,
      outputPath: path.relative(projectDir, outAbs),
      size: f.content.length,
      lineCount: text.length === 0 ? 0 : text.split('\n').length,
    });
  }
  return results;
}
