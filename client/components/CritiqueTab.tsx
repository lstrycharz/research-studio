import { useEffect, useState } from 'react';
import { useSkillStream } from '../hooks/useSkillStream';
import { StreamPanel } from './StreamPanel';
import { CitedText } from './CitedText';
import type { Citation } from '@shared/citations';
import type { Model, ProviderId, Settings } from '@shared/types';

interface NoteFile {
  name: string;
  path: string;
  size: number;
  mtime: string;
}

type DiversityBadge = { color: string; label: string } | null;

interface Props {
  slug: string;
  onCitationClick: (c: Citation) => void;
}

export function CritiqueTab({ slug, onCitationClick }: Props) {
  const [drafts, setDrafts] = useState<NoteFile[]>([]);
  const [draftPath, setDraftPath] = useState('');
  const [question, setQuestion] = useState('');
  const [badge, setBadge] = useState<DiversityBadge>(null);
  const critique = useSkillStream();

  useEffect(() => {
    fetch(`/api/projects/${slug}/notes`)
      .then((r) => r.json() as Promise<NoteFile[]>)
      .then((files) => {
        const candidates = files.filter(
          (f) => f.name.startsWith('brainstorm-') || f.name === 'findings.md',
        );
        setDrafts(candidates);
        if (candidates.length > 0) setDraftPath(candidates[0].path);
      })
      .catch(() => setDrafts([]));
  }, [slug, critique.status]);

  useEffect(() => {
    Promise.all([
      fetch('/api/settings').then((r) => r.json() as Promise<Settings>),
      fetch('/api/models').then((r) => r.json() as Promise<Record<ProviderId, Model[]>>),
    ])
      .then(([s, m]) => setBadge(diversityBadge(s, m)))
      .catch(() => setBadge(null));
  }, []);

  const canRun =
    draftPath.length > 0 && question.trim().length > 0 && critique.status !== 'streaming';

  return (
    <section>
      {badge && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '4px',
            background: badge.color,
            color: 'white',
            marginBottom: '1rem',
            fontSize: '0.9rem',
          }}
        >
          {badge.label}
        </div>
      )}

      <label style={{ display: 'block', marginBottom: '0.5rem' }}>
        <div style={{ fontWeight: 600 }}>Draft to attack</div>
        {drafts.length === 0 ? (
          <span style={{ color: '#666' }}>No drafts yet — run a brainstorm first.</span>
        ) : (
          <select
            value={draftPath}
            onChange={(e) => setDraftPath(e.target.value)}
            style={{ width: '100%', padding: '0.5rem' }}
          >
            {drafts.map((d) => (
              <option key={d.path} value={d.path}>{d.name} ({(d.size / 1024).toFixed(1)} KB)</option>
            ))}
          </select>
        )}
      </label>

      <label style={{ display: 'block', marginBottom: '0.5rem' }}>
        <div style={{ fontWeight: 600 }}>Question the draft is answering</div>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={2}
          style={{ width: '100%', padding: '0.5rem', fontFamily: 'inherit' }}
        />
      </label>

      <button
        onClick={() => critique.run(`/api/projects/${slug}/skills/critique`, { question, draftPath })}
        disabled={!canRun}
        style={{ padding: '0.5rem 1rem' }}
      >
        {critique.status === 'streaming' ? 'Running…' : 'Have an independent reviewer attack this'}
      </button>

      <StreamPanel
        stream={critique}
        renderText={(t) => <CitedText text={t} onCitationClick={onCitationClick} />}
      />
    </section>
  );
}

function diversityBadge(s: Settings, models: Record<ProviderId, Model[]>): DiversityBadge {
  if (!s.roles) {
    return { color: '#64748b', label: 'Set Thinker and Critic in /settings first.' };
  }
  if (
    s.roles.thinker.provider === s.roles.critic.provider &&
    s.roles.thinker.model === s.roles.critic.model
  ) {
    return {
      color: '#dc2626',
      label: 'Critic isolation broken — Thinker and Critic share provider AND model.',
    };
  }
  const t = nameOf(s.roles.thinker.provider, s.roles.thinker.model, models);
  const c = nameOf(s.roles.critic.provider, s.roles.critic.model, models);
  if (s.roles.thinker.provider === s.roles.critic.provider) {
    return {
      color: '#d97706',
      label: `Amber: same provider — Thinker ${t}, Critic ${c}. Partial Critic independence.`,
    };
  }
  return {
    color: '#16a34a',
    label: `Green: Thinker ${t}, Critic ${c}. Critic is on a different provider.`,
  };
}

function nameOf(provider: ProviderId, modelId: string, models: Record<ProviderId, Model[]>): string {
  const found = models[provider]?.find((m) => m.id === modelId);
  return found ? found.name : `${provider}/${modelId}`;
}
