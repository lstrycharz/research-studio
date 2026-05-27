import type { ReactNode } from 'react';
import type { UseSkillStream } from '../hooks/useSkillStream';

interface Props {
  stream: UseSkillStream;
  renderText?: (text: string) => ReactNode;
}

export function StreamPanel({ stream, renderText }: Props) {
  const { text, status, error, usage, elapsedMs, cancel } = stream;
  if (status === 'idle') return null;

  return (
    <div style={{ marginTop: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.85rem', color: '#666', marginBottom: '0.25rem' }}>
        <span>{statusLabel(status)}</span>
        <span>· {(elapsedMs / 1000).toFixed(1)}s</span>
        {usage && (
          <span>· {usage.inputTokens.toLocaleString()} in / {usage.outputTokens.toLocaleString()} out</span>
        )}
        {status === 'streaming' && (
          <button onClick={cancel} style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem' }}>
            Cancel
          </button>
        )}
      </div>
      {error && <div style={{ color: '#dc2626', marginBottom: '0.5rem' }}>Error: {error}</div>}
      <pre style={{
        whiteSpace: 'pre-wrap',
        background: '#f8fafc',
        border: '1px solid #e5e7eb',
        borderRadius: '4px',
        padding: '0.75rem',
        fontFamily: 'inherit',
        fontSize: '0.95rem',
        minHeight: '6rem',
        maxHeight: '480px',
        overflowY: 'auto',
      }}>{renderText ? renderText(text) : text}</pre>
    </div>
  );
}

function statusLabel(status: string): string {
  switch (status) {
    case 'streaming': return 'Streaming…';
    case 'done': return 'Done';
    case 'error': return 'Error';
    case 'cancelled': return 'Cancelled';
    default: return '';
  }
}
