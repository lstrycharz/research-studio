import { useEffect, useMemo, useRef, useState } from 'react';
import type { Citation } from '@shared/citations';

interface Props {
  slug: string;
  citation: Citation;
  onClose: () => void;
}

export function SourceViewer({ slug, citation, onClose }: Props) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const startRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setContent(null);
    setError(null);
    fetch(`/api/projects/${slug}/file?path=${encodeURIComponent(citation.path)}`)
      .then(async (r) => {
        if (!r.ok) {
          const body = (await r.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `HTTP ${r.status}`);
        }
        return (await r.json()) as { content: string };
      })
      .then((d) => setContent(d.content))
      .catch((e: Error) => setError(e.message));
  }, [slug, citation.path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (content && startRef.current) {
      startRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [content]);

  const lines = useMemo(() => content?.split('\n') ?? [], [content]);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'white',
          borderRadius: '6px',
          width: 'min(960px, 90vw)',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
        }}
      >
        <header
          style={{
            padding: '0.75rem 1rem',
            borderBottom: '1px solid #eee',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>{citation.path}</div>
            <div style={{ color: '#666', fontSize: '0.85rem' }}>
              Lines {citation.startLine}–{citation.endLine}
            </div>
          </div>
          <button onClick={onClose} style={{ padding: '0.25rem 0.75rem' }}>Close (Esc)</button>
        </header>
        <div
          style={{
            overflowY: 'auto',
            padding: '0.5rem',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '0.85rem',
          }}
        >
          {error && <div style={{ color: '#dc2626', padding: '1rem' }}>Failed to load: {error}</div>}
          {!content && !error && <div style={{ padding: '1rem', color: '#666' }}>Loading…</div>}
          {content && (
            <pre style={{ margin: 0 }}>
              {lines.map((line, i) => {
                const lineNum = i + 1;
                const highlighted = lineNum >= citation.startLine && lineNum <= citation.endLine;
                const isStart = lineNum === citation.startLine;
                return (
                  <div
                    key={lineNum}
                    ref={isStart ? startRef : undefined}
                    style={{
                      display: 'flex',
                      background: highlighted ? '#fef3c7' : 'transparent',
                      padding: '0 0.25rem',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        width: '4rem',
                        textAlign: 'right',
                        paddingRight: '0.75rem',
                        color: '#94a3b8',
                        userSelect: 'none',
                      }}
                    >
                      {lineNum}
                    </span>
                    <span style={{ whiteSpace: 'pre-wrap', flex: 1 }}>{line || ' '}</span>
                  </div>
                );
              })}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
