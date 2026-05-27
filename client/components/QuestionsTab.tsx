import { useEffect, useState } from 'react';
import { useSkillStream } from '../hooks/useSkillStream';
import { StreamPanel } from './StreamPanel';

const FILE_PATH = 'notes/questions.md';

export function QuestionsTab({ slug }: { slug: string }) {
  const [content, setContent] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intake = useSkillStream();

  useEffect(() => {
    fetch(`/api/projects/${slug}/file?path=${encodeURIComponent(FILE_PATH)}`)
      .then((r) => (r.ok ? r.json() : Promise.resolve({ content: '' })))
      .then((d: { content?: string }) => setContent(d.content ?? ''))
      .catch((e: Error) => setError(e.message));
  }, [slug]);

  const save = async () => {
    try {
      await fetch(`/api/projects/${slug}/file`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: FILE_PATH, content }),
      });
      setSavedAt(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
        <button
          onClick={() => intake.run(`/api/projects/${slug}/skills/intake`)}
          disabled={intake.status === 'streaming'}
        >
          {intake.status === 'streaming' ? 'Running intake…' : 'Run intake'}
        </button>
        <span style={{ color: '#666', fontSize: '0.9rem' }}>
          Summarizes <code>sources/</code> into <code>sources/index.md</code>.
        </span>
      </div>

      <StreamPanel stream={intake} />

      <div style={{ marginTop: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>Sub-questions</h3>
        <p style={{ color: '#666', fontSize: '0.85rem', marginTop: 0 }}>
          One per line, prefixed with <code>-</code>. Saved to <code>{FILE_PATH}</code>.
        </p>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={save}
          rows={10}
          style={{ width: '100%', fontFamily: 'monospace', padding: '0.5rem' }}
          placeholder="- What is the size of the market?&#10;- Who are the top three competitors?"
        />
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
          <button onClick={save}>Save</button>
          {savedAt && <span style={{ color: '#16a34a', fontSize: '0.85rem' }}>Saved.</span>}
          {error && <span style={{ color: '#dc2626' }}>Error: {error}</span>}
        </div>
      </div>
    </section>
  );
}

export function parseSubQuestions(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*[-*]\s+/, '').trim())
    .filter((l) => l.length > 0);
}
