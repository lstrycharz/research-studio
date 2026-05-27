import path from 'node:path';
import type { ConvertedFile } from './types';

type ColumnType = 'number' | 'date' | 'boolean' | 'string' | 'empty';

interface ColumnStats {
  name: string;
  guessedType: ColumnType;
  sampleValues: string[];
}

export async function ingestCsv(originalName: string, input: Buffer): Promise<ConvertedFile[]> {
  const base = path.basename(originalName, path.extname(originalName));
  const summary = generateCsvSummary(originalName, input);
  return [
    { filename: `${base}.csv`, content: input },
    { filename: `${base}.summary.md`, content: Buffer.from(summary, 'utf-8') },
  ];
}

export function generateCsvSummary(originalName: string, input: Buffer): string {
  const text = input.toString('utf-8');
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) {
    return `# ${originalName}\n\n_Empty file._\n`;
  }
  const header = splitRow(lines[0]);
  const rows = lines.slice(1).map(splitRow);
  const stats = header.map((name, i) => columnStats(name, rows.map((r) => r[i] ?? '')));

  let md = `# ${originalName}\n\n`;
  md += `Rows: **${rows.length}**, columns: **${header.length}**\n\n`;
  md += `## Columns\n\n| # | Name | Type | Sample values |\n|---|---|---|---|\n`;
  stats.forEach((s, i) => {
    md += `| ${i + 1} | ${escapePipe(s.name)} | ${s.guessedType} | ${s.sampleValues.map(escapePipe).join(', ')} |\n`;
  });

  const head = rows.slice(0, 5);
  if (head.length > 0) {
    md += `\n## Head (first ${head.length} rows)\n\n`;
    md += `| ${header.map(escapePipe).join(' | ')} |\n`;
    md += `| ${header.map(() => '---').join(' | ')} |\n`;
    head.forEach((r) => {
      md += `| ${header.map((_, i) => escapePipe(r[i] ?? '')).join(' | ')} |\n`;
    });
  }
  return md;
}

function splitRow(line: string): string[] {
  // Minimal CSV split; handles double-quoted fields with commas inside, no escaped quotes.
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

function columnStats(name: string, values: string[]): ColumnStats {
  const nonEmpty = values.filter((v) => v !== '').slice(0, 100);
  const sampleValues = nonEmpty.slice(0, 3);
  return {
    name: name.trim(),
    guessedType: guessType(nonEmpty),
    sampleValues,
  };
}

function guessType(values: string[]): ColumnType {
  if (values.length === 0) return 'empty';
  if (values.every((v) => v === 'true' || v === 'false' || v === '0' || v === '1')) return 'boolean';
  if (values.every((v) => !Number.isNaN(Number(v)))) return 'number';
  if (values.every((v) => !Number.isNaN(Date.parse(v)))) return 'date';
  return 'string';
}

function escapePipe(s: string): string {
  return s.replace(/\|/g, '\\|');
}
