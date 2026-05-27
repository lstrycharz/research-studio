import { describe, it, expect } from 'vitest';
import { generateCsvSummary, ingestCsv } from './csv';

const SIMPLE = `name,age,joined
alice,30,2024-01-15
bob,25,2024-03-22
carol,35,2023-11-08
`;

describe('generateCsvSummary', () => {
  it('reports_row_and_column_counts', () => {
    const md = generateCsvSummary('people.csv', Buffer.from(SIMPLE));
    expect(md).toContain('Rows: **3**');
    expect(md).toContain('columns: **3**');
  });

  it('lists_column_names_and_types', () => {
    const md = generateCsvSummary('people.csv', Buffer.from(SIMPLE));
    expect(md).toContain('| name | string |');
    expect(md).toContain('| age | number |');
    expect(md).toContain('| joined | date |');
  });

  it('renders_a_head_sample_as_markdown_table', () => {
    const md = generateCsvSummary('people.csv', Buffer.from(SIMPLE));
    expect(md).toContain('## Head');
    expect(md).toContain('| alice | 30 | 2024-01-15 |');
  });

  it('handles_empty_file_gracefully', () => {
    const md = generateCsvSummary('empty.csv', Buffer.from(''));
    expect(md).toContain('Empty file');
  });
});

describe('ingestCsv', () => {
  it('returns_passthrough_csv_and_summary_md', async () => {
    const files = await ingestCsv('people.csv', Buffer.from(SIMPLE));
    expect(files.map((f) => f.filename)).toEqual(['people.csv', 'people.summary.md']);
    expect(files[0].content.toString()).toBe(SIMPLE);
    expect(files[1].content.toString()).toContain('Rows: **3**');
  });
});
