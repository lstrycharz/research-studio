import { useEffect, useState } from 'react';
import { useSkillStream } from '../hooks/useSkillStream';
import { StreamPanel } from './StreamPanel';
import { CitedText } from './CitedText';
import { parseSubQuestions } from './QuestionsTab';
import type { Citation } from '@shared/citations';

interface Props {
  slug: string;
  onCitationClick: (c: Citation) => void;
}

export function BrainstormTab({ slug, onCitationClick }: Props) {
  const [subQuestions, setSubQuestions] = useState<string[]>([]);
  const [picked, setPicked] = useState<string>('');
  const brainstorm = useSkillStream();

  useEffect(() => {
    fetch(`/api/projects/${slug}/file?path=${encodeURIComponent('notes/questions.md')}`)
      .then((r) => (r.ok ? r.json() : Promise.resolve({ content: '' })))
      .then((d: { content?: string }) => {
        const parsed = parseSubQuestions(d.content ?? '');
        setSubQuestions(parsed);
        if (parsed.length > 0) setPicked(parsed[0]);
      })
      .catch(() => setSubQuestions([]));
  }, [slug]);

  const canRun = picked.length > 0 && brainstorm.status !== 'streaming';

  return (
    <section>
      {subQuestions.length === 0 ? (
        <p style={{ color: '#666' }}>
          No sub-questions yet. Add some in the Questions tab.
        </p>
      ) : (
        <>
          <label style={{ display: 'block', marginBottom: '0.5rem' }}>
            <div style={{ fontWeight: 600 }}>Sub-question</div>
            <select
              value={picked}
              onChange={(e) => setPicked(e.target.value)}
              style={{ width: '100%', padding: '0.5rem' }}
            >
              {subQuestions.map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => brainstorm.run(`/api/projects/${slug}/skills/brainstorm`, { subQuestion: picked })}
            disabled={!canRun}
            style={{ padding: '0.5rem 1rem' }}
          >
            {brainstorm.status === 'streaming' ? 'Running…' : 'Run brainstorm'}
          </button>
        </>
      )}

      <StreamPanel
        stream={brainstorm}
        renderText={(t) => <CitedText text={t} onCitationClick={onCitationClick} />}
      />
    </section>
  );
}
