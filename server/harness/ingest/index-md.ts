import fs from 'node:fs/promises';
import path from 'node:path';

export interface SourceIndexRow {
  filename: string;
  size: number;
  lineCount: number;
}

const INDEX_FILE = 'index.md';

/**
 * Lists every file in <projectDir>/sources/ except index.md itself,
 * and writes a placeholder Markdown index. The LLM intake step in the
 * next chunk replaces this with summaries, status, and ownership.
 */
export async function writePlaceholderIndex(projectDir: string): Promise<SourceIndexRow[]> {
  const sourcesDir = path.join(projectDir, 'sources');
  const entries = (await fs.readdir(sourcesDir)).filter((e) => e !== INDEX_FILE).sort();

  const rows: SourceIndexRow[] = [];
  for (const entry of entries) {
    const stat = await fs.stat(path.join(sourcesDir, entry));
    if (!stat.isFile()) continue;
    const buf = await fs.readFile(path.join(sourcesDir, entry));
    rows.push({
      filename: entry,
      size: stat.size,
      lineCount: buf.toString('utf-8').split('\n').length,
    });
  }

  let md = '# Sources index\n\n';
  md += '_Placeholder. Run intake to populate summaries._\n\n';
  md += '| File | Size (bytes) | Lines | Status | Summary |\n|---|---|---|---|---|\n';
  for (const r of rows) {
    md += `| ${r.filename} | ${r.size} | ${r.lineCount} | new | _(pending)_ |\n`;
  }
  await fs.writeFile(path.join(sourcesDir, INDEX_FILE), md);
  return rows;
}
