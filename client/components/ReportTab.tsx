import { useEffect, useState } from 'react';
import { CitedText } from './CitedText';
import { DiffView } from './DiffView';
import type { Citation } from '@shared/citations';

interface NoteFile {
  name: string;
  path: string;
  size: number;
  mtime: string;
}

interface Pushback {
  timestamp: string;
  findingId: string;
  reason: string;
}

interface Props {
  slug: string;
  onCitationClick: (c: Citation) => void;
}

export function ReportTab({ slug, onCitationClick }: Props) {
  const [findings, setFindings] = useState<string>('');
  const [drafts, setDrafts] = useState<NoteFile[]>([]);
  const [diffDraft, setDiffDraft] = useState<string>('');
  const [diffBefore, setDiffBefore] = useState<string | null>(null);
  const [pushbacks, setPushbacks] = useState<Pushback[]>([]);

  useEffect(() => {
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function refreshAll() {
    const [findingsRes, notesRes, pbRes] = await Promise.all([
      fetch(`/api/projects/${slug}/file?path=${encodeURIComponent('notes/findings.md')}`),
      fetch(`/api/projects/${slug}/notes`),
      fetch(`/api/projects/${slug}/pushbacks`),
    ]);
    if (findingsRes.ok) {
      const d = (await findingsRes.json()) as { content: string };
      setFindings(d.content);
    } else {
      setFindings('');
    }
    if (notesRes.ok) {
      const files = (await notesRes.json()) as NoteFile[];
      const candidates = files.filter(
        (f) => f.name.startsWith('brainstorm-') || f.name.startsWith('critique-'),
      );
      setDrafts(candidates);
      if (!diffDraft && candidates.length > 0) setDiffDraft(candidates[0].path);
    }
    if (pbRes.ok) setPushbacks((await pbRes.json()) as Pushback[]);
  }

  useEffect(() => {
    if (!diffDraft) {
      setDiffBefore(null);
      return;
    }
    fetch(`/api/projects/${slug}/file?path=${encodeURIComponent(diffDraft)}`)
      .then((r) => (r.ok ? r.json() : Promise.resolve({ content: '' })))
      .then((d: { content?: string }) => setDiffBefore(d.content ?? ''))
      .catch(() => setDiffBefore(null));
  }, [diffDraft, slug]);

  const copyMarkdown = async () => {
    await navigator.clipboard.writeText(findings);
  };

  return (
    <section>
      <header style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Findings</h2>
        <button onClick={copyMarkdown} disabled={!findings}>Copy Markdown</button>
        <a
          href={`/api/projects/${slug}/export/html`}
          style={{ padding: '0.4rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '4px', textDecoration: 'none', color: '#0f172a' }}
        >
          Download HTML
        </a>
        <a
          href={`/api/projects/${slug}/export/md`}
          style={{ padding: '0.4rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '4px', textDecoration: 'none', color: '#0f172a' }}
        >
          Download MD
        </a>
        <button onClick={refreshAll} style={{ marginLeft: 'auto' }}>Refresh</button>
      </header>

      {findings ? (
        <pre style={{ whiteSpace: 'pre-wrap', background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: '4px', padding: '0.75rem', fontFamily: 'inherit', fontSize: '0.95rem' }}>
          <CitedText text={findings} onCitationClick={onCitationClick} />
        </pre>
      ) : (
        <p style={{ color: '#666' }}>
          <code>notes/findings.md</code> is empty. Run synthesize from the Critique tab.
        </p>
      )}

      {drafts.length > 0 && (
        <section style={{ marginTop: '2rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Diff against a prior draft</h3>
          <select
            value={diffDraft}
            onChange={(e) => setDiffDraft(e.target.value)}
            style={{ padding: '0.4rem', marginBottom: '0.5rem' }}
          >
            {drafts.map((d) => (
              <option key={d.path} value={d.path}>{d.name}</option>
            ))}
          </select>
          {diffBefore !== null && findings && (
            <DiffView before={diffBefore} after={findings} />
          )}
        </section>
      )}

      {pushbacks.length > 0 && (
        <section style={{ marginTop: '2rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Push-backs</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {pushbacks.map((p, i) => (
              <li key={i} style={{ border: '1px solid #eee', borderRadius: '4px', padding: '0.5rem 0.75rem', marginBottom: '0.5rem' }}>
                <div style={{ fontWeight: 600 }}>{p.findingId}</div>
                <div style={{ color: '#666', fontSize: '0.8rem' }}>{new Date(p.timestamp).toLocaleString()}</div>
                <div style={{ marginTop: '0.25rem', whiteSpace: 'pre-wrap' }}>{p.reason}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
