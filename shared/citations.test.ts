import { describe, it, expect } from 'vitest';
import { parseCitations } from './citations';

describe('parseCitations', () => {
  it('returns_single_text_segment_when_no_citation_present', () => {
    expect(parseCitations('plain text')).toEqual([{ type: 'text', text: 'plain text' }]);
  });

  it('extracts_citation_with_path_and_line_range', () => {
    const segs = parseCitations('See [source: sources/a.md:L10-L20] for the claim.');
    expect(segs).toEqual([
      { type: 'text', text: 'See ' },
      { type: 'citation', citation: { path: 'sources/a.md', startLine: 10, endLine: 20 } },
      { type: 'text', text: ' for the claim.' },
    ]);
  });

  it('handles_multiple_citations_in_one_block', () => {
    const segs = parseCitations(
      'A [source: a.md:L1-L2] and B [source: b.md:L5-L6].',
    );
    const citations = segs.filter((s) => s.type === 'citation');
    expect(citations).toHaveLength(2);
    expect((citations[0] as { citation: { path: string } }).citation.path).toBe('a.md');
    expect((citations[1] as { citation: { path: string } }).citation.path).toBe('b.md');
  });

  it('handles_nested_path_with_slashes', () => {
    const segs = parseCitations('[source: sources/sub/file.md:L1-L5]');
    expect(segs[0]).toEqual({
      type: 'citation',
      citation: { path: 'sources/sub/file.md', startLine: 1, endLine: 5 },
    });
  });

  it('leaves_malformed_citation_as_plain_text', () => {
    const segs = parseCitations('[source: bad-format]');
    expect(segs).toEqual([{ type: 'text', text: '[source: bad-format]' }]);
  });

  it('handles_empty_input', () => {
    expect(parseCitations('')).toEqual([]);
  });
});
