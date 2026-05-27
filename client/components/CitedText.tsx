import { Fragment } from 'react';
import { parseCitations, type Citation } from '@shared/citations';

interface Props {
  text: string;
  onCitationClick: (citation: Citation) => void;
}

export function CitedText({ text, onCitationClick }: Props) {
  const segments = parseCitations(text);
  return (
    <>
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return <Fragment key={i}>{seg.text}</Fragment>;
        }
        const c = seg.citation;
        return (
          <button
            key={i}
            onClick={() => onCitationClick(c)}
            style={{
              display: 'inline',
              padding: '0 0.35rem',
              margin: '0 0.1rem',
              background: '#dbeafe',
              border: '1px solid #93c5fd',
              borderRadius: '3px',
              fontFamily: 'monospace',
              fontSize: '0.85em',
              cursor: 'pointer',
              color: '#1e3a8a',
            }}
            title={`Open ${c.path} at lines ${c.startLine}–${c.endLine}`}
          >
            {c.path}:L{c.startLine}-L{c.endLine}
          </button>
        );
      })}
    </>
  );
}
