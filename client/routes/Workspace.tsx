import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { SourcesTab } from '../components/SourcesTab';

type Tab = 'sources' | 'questions' | 'brainstorm' | 'critique' | 'report';

const TABS: { id: Tab; label: string }[] = [
  { id: 'sources', label: 'Sources' },
  { id: 'questions', label: 'Questions' },
  { id: 'brainstorm', label: 'Brainstorm' },
  { id: 'critique', label: 'Critique' },
  { id: 'report', label: 'Report' },
];

export function Workspace() {
  const { slug } = useParams<{ slug: string }>();
  const [tab, setTab] = useState<Tab>('sources');

  if (!slug) return <main style={{ padding: '2rem' }}>Missing project slug.</main>;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '960px' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>{slug}</h1>
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #ddd', marginBottom: '1.5rem' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '0.5rem 1rem',
              border: 'none',
              borderBottom: tab === t.id ? '2px solid #0f172a' : '2px solid transparent',
              background: 'transparent',
              fontWeight: tab === t.id ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'sources' && <SourcesTab slug={slug} />}
      {tab !== 'sources' && (
        <div style={{ color: '#666' }}>
          The {tab} tab lands in a later chunk.
        </div>
      )}
    </main>
  );
}
