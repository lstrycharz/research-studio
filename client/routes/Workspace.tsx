import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { SourcesTab } from '../components/SourcesTab';
import { QuestionsTab } from '../components/QuestionsTab';
import { BrainstormTab } from '../components/BrainstormTab';
import { CritiqueTab } from '../components/CritiqueTab';
import { ReportTab } from '../components/ReportTab';
import { CostMeter } from '../components/CostMeter';
import { SourceViewer } from '../components/SourceViewer';
import type { Citation } from '@shared/citations';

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
  const [openCitation, setOpenCitation] = useState<Citation | null>(null);

  if (!slug) return <main style={{ padding: '2rem' }}>Missing project slug.</main>;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '960px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <h1 style={{ marginBottom: '0.5rem' }}>{slug}</h1>
        <CostMeter slug={slug} refreshKey={tab} />
      </div>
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
      {tab === 'questions' && <QuestionsTab slug={slug} />}
      {tab === 'brainstorm' && <BrainstormTab slug={slug} onCitationClick={setOpenCitation} />}
      {tab === 'critique' && <CritiqueTab slug={slug} onCitationClick={setOpenCitation} />}
      {tab === 'report' && <ReportTab slug={slug} onCitationClick={setOpenCitation} />}

      {openCitation && (
        <SourceViewer
          slug={slug}
          citation={openCitation}
          onClose={() => setOpenCitation(null)}
        />
      )}
    </main>
  );
}
