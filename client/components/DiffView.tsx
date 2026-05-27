import { useMemo } from 'react';
import { diffLines } from 'diff';

interface Props {
  before: string;
  after: string;
}

export function DiffView({ before, after }: Props) {
  const parts = useMemo(() => diffLines(before, after), [before, after]);
  return (
    <pre
      style={{
        background: '#f8fafc',
        border: '1px solid #e5e7eb',
        borderRadius: '4px',
        padding: '0.75rem',
        margin: 0,
        whiteSpace: 'pre-wrap',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '0.85rem',
        maxHeight: '480px',
        overflowY: 'auto',
      }}
    >
      {parts.map((part, i) => {
        const color = part.added ? '#16a34a' : part.removed ? '#dc2626' : '#475569';
        const bg = part.added ? '#dcfce7' : part.removed ? '#fee2e2' : 'transparent';
        const prefix = part.added ? '+ ' : part.removed ? '- ' : '  ';
        return (
          <span key={i} style={{ color, background: bg, display: 'block' }}>
            {part.value
              .split('\n')
              .map((line, j, arr) =>
                j === arr.length - 1 && line === '' ? null : (
                  <span key={j} style={{ display: 'block' }}>
                    {prefix}
                    {line}
                  </span>
                ),
              )}
          </span>
        );
      })}
    </pre>
  );
}
