import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface ProjectSummary {
  slug: string;
  primaryQuestion: string;
  createdAt: string;
}

export function Welcome() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [name, setName] = useState('');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/projects')
      .then((r) => r.json() as Promise<ProjectSummary[]>)
      .then(setProjects)
      .catch((e: Error) => setError(e.message));
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, primaryQuestion: question }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const created = (await res.json()) as ProjectSummary;
      navigate(`/p/${created.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '720px' }}>
      <h1>Claude Research Studio</h1>

      <section style={{ marginTop: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem' }}>New project</h2>
        <form onSubmit={create} style={{ display: 'grid', gap: '0.5rem', maxWidth: '540px' }}>
          <label>
            <div style={{ fontWeight: 600 }}>Name</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Skincare"
              style={{ width: '100%', padding: '0.5rem' }}
              required
            />
          </label>
          <label>
            <div style={{ fontWeight: 600 }}>Primary question</div>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Should we acquire Acme?"
              rows={3}
              style={{ width: '100%', padding: '0.5rem', fontFamily: 'inherit' }}
              required
            />
          </label>
          <button type="submit" disabled={creating} style={{ padding: '0.5rem 1rem', width: 'fit-content' }}>
            {creating ? 'Creating…' : 'Create'}
          </button>
          {error && <div style={{ color: '#dc2626' }}>Error: {error}</div>}
        </form>
      </section>

      <section style={{ marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.1rem' }}>Projects</h2>
        {projects === null && <p>Loading…</p>}
        {projects && projects.length === 0 && <p style={{ color: '#666' }}>No projects yet.</p>}
        {projects && projects.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {projects.map((p) => (
              <li key={p.slug} style={{ margin: '0.5rem 0', padding: '0.5rem', border: '1px solid #eee', borderRadius: '4px' }}>
                <Link to={`/p/${p.slug}`} style={{ fontWeight: 600 }}>{p.slug}</Link>
                <div style={{ color: '#666', fontSize: '0.9rem' }}>{p.primaryQuestion}</div>
                <div style={{ color: '#999', fontSize: '0.8rem' }}>{new Date(p.createdAt).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
