import { useCallback, useEffect, useRef, useState } from 'react';
import type { Model, ProviderId, Settings } from '@shared/types';

interface SourceRow {
  filename: string;
  size: number;
  lineCount: number;
}

interface SourcesListing {
  sources: SourceRow[];
  totalChars: number;
  estTokens: number;
}

interface UploadError {
  filename: string;
  error: string;
}

interface UploadResponse {
  ingested: { outputName: string }[];
  errors: UploadError[];
  listing: SourcesListing;
}

type ModelMap = Record<ProviderId, Model[]>;

export function SourcesTab({ slug }: { slug: string }) {
  const [listing, setListing] = useState<SourcesListing | null>(null);
  const [thinkerContextWindow, setThinkerContextWindow] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<UploadError[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/projects/${slug}/sources`);
    if (!res.ok) {
      setError(`Failed to load sources (HTTP ${res.status})`);
      return;
    }
    setListing((await res.json()) as SourcesListing);
  }, [slug]);

  useEffect(() => {
    refresh();
    loadThinkerContextWindow().then(setThinkerContextWindow).catch(() => setThinkerContextWindow(null));
  }, [refresh]);

  const upload = async (files: FileList | File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    setErrors([]);
    try {
      const form = new FormData();
      for (const f of Array.from(files)) form.append('file', f);
      const res = await fetch(`/api/projects/${slug}/sources`, { method: 'POST', body: form });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const body = (await res.json()) as UploadResponse;
      setErrors(body.errors);
      setListing(body.listing);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    upload(e.dataTransfer.files);
  };

  const budget = computeBudget(listing, thinkerContextWindow);

  return (
    <section>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          padding: '2rem',
          border: `2px dashed ${dragging ? '#0f172a' : '#bbb'}`,
          borderRadius: '6px',
          textAlign: 'center',
          background: dragging ? '#f1f5f9' : '#fafafa',
          cursor: 'pointer',
          marginBottom: '1rem',
        }}
      >
        {uploading ? 'Uploading…' : 'Drop files here or click to choose. Accepted: .pdf .docx .csv .md .txt'}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.csv,.md,.txt"
          onChange={(e) => e.target.files && upload(e.target.files)}
          style={{ display: 'none' }}
        />
      </div>

      {error && <div style={{ color: '#dc2626', marginBottom: '1rem' }}>Error: {error}</div>}
      {errors.length > 0 && (
        <ul style={{ color: '#dc2626', marginBottom: '1rem' }}>
          {errors.map((e) => (
            <li key={e.filename}>{e.filename}: {e.error}</li>
          ))}
        </ul>
      )}

      {budget && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            background: budget.color,
            color: 'white',
            borderRadius: '4px',
            marginBottom: '1rem',
            fontSize: '0.9rem',
          }}
        >
          {budget.label}
        </div>
      )}

      {listing && listing.sources.length === 0 && (
        <p style={{ color: '#666' }}>No sources yet.</p>
      )}

      {listing && listing.sources.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #eee' }}>
              <th style={{ padding: '0.5rem' }}>File</th>
              <th style={{ padding: '0.5rem' }}>Size</th>
              <th style={{ padding: '0.5rem' }}>Lines</th>
            </tr>
          </thead>
          <tbody>
            {listing.sources.map((s) => (
              <tr key={s.filename} style={{ borderBottom: '1px solid #f3f3f3' }}>
                <td style={{ padding: '0.5rem', fontFamily: 'monospace' }}>{s.filename}</td>
                <td style={{ padding: '0.5rem' }}>{formatBytes(s.size)}</td>
                <td style={{ padding: '0.5rem' }}>{s.lineCount.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

interface Budget {
  label: string;
  color: string;
}

function computeBudget(listing: SourcesListing | null, contextWindow: number | null): Budget | null {
  if (!listing) return null;
  if (!contextWindow) {
    return {
      label: `Estimated ${listing.estTokens.toLocaleString()} tokens. Set a Thinker model in /settings to see budget headroom.`,
      color: '#64748b',
    };
  }
  const ratio = listing.estTokens / contextWindow;
  const pct = (ratio * 100).toFixed(0);
  if (ratio < 0.5) {
    return {
      label: `~${listing.estTokens.toLocaleString()} tokens — ${pct}% of the Thinker's ${contextWindow.toLocaleString()}-token window.`,
      color: '#16a34a',
    };
  }
  if (ratio < 0.8) {
    return {
      label: `~${listing.estTokens.toLocaleString()} tokens — ${pct}% of the Thinker's window. Approaching the budget.`,
      color: '#d97706',
    };
  }
  return {
    label: `~${listing.estTokens.toLocaleString()} tokens — ${pct}% of the Thinker's ${contextWindow.toLocaleString()}-token window. Trim sources before running brainstorm.`,
    color: '#dc2626',
  };
}

async function loadThinkerContextWindow(): Promise<number | null> {
  const [s, m] = await Promise.all([
    fetch('/api/settings').then((r) => r.json() as Promise<Settings>),
    fetch('/api/models').then((r) => r.json() as Promise<ModelMap>),
  ]);
  const thinker = s.roles?.thinker;
  if (!thinker) return null;
  const found = m[thinker.provider]?.find((mm) => mm.id === thinker.model);
  return found?.contextWindow ?? null;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
