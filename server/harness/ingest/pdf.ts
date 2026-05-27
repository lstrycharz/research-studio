import { spawn } from 'node:child_process';
import path from 'node:path';
import type { ConvertedFile } from './types';

export async function ingestPdf(originalName: string, input: Buffer): Promise<ConvertedFile[]> {
  const text = await runPdfToText(input);
  // pdftotext separates pages with form feed (\f). Wrap each with a page marker so
  // the brainstorm model can cite by page number even though the citation contract
  // is line-range-based (the marker still helps the reader.)
  const pages = text.split('\f');
  const wrapped = pages
    .map((p, i) => `<!-- page: ${i + 1} -->\n${p.replace(/\n+$/, '').trim()}`)
    .join('\n\n');
  const base = path.basename(originalName, path.extname(originalName));
  return [{ filename: `${base}.md`, content: Buffer.from(wrapped, 'utf-8') }];
}

function runPdfToText(input: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn('pdftotext', ['-layout', '-', '-']);
    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    proc.stdout.on('data', (c: Buffer) => chunks.push(c));
    proc.stderr.on('data', (c: Buffer) => errChunks.push(c));
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`pdftotext exited ${code}: ${Buffer.concat(errChunks).toString('utf-8')}`));
        return;
      }
      resolve(Buffer.concat(chunks).toString('utf-8'));
    });
    proc.stdin.write(input);
    proc.stdin.end();
  });
}
