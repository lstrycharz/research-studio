export interface Citation {
  path: string;
  startLine: number;
  endLine: number;
}

export type CitedSegment = { type: 'text'; text: string } | { type: 'citation'; citation: Citation };

const CITATION_RE = /\[source:\s*([^:\]\s]+):L(\d+)-L(\d+)\]/g;

/**
 * Splits a stream of brainstorm/critique output into plain text segments
 * and citation segments. The citation contract is the literal token
 *   [source: <path>:L<start>-L<end>]
 * Anything else is rendered verbatim — including a malformed citation,
 * which falls through as plain text.
 */
export function parseCitations(text: string): CitedSegment[] {
  const segments: CitedSegment[] = [];
  let cursor = 0;
  const re = new RegExp(CITATION_RE.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: 'text', text: text.slice(cursor, match.index) });
    }
    const [, path, start, end] = match;
    segments.push({
      type: 'citation',
      citation: { path, startLine: Number(start), endLine: Number(end) },
    });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) {
    segments.push({ type: 'text', text: text.slice(cursor) });
  }
  return segments;
}
