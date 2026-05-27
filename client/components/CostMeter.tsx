import { useEffect, useState } from 'react';

interface CostSummary {
  totalUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export function CostMeter({ slug, refreshKey }: { slug: string; refreshKey?: unknown }) {
  const [summary, setSummary] = useState<CostSummary | null>(null);

  useEffect(() => {
    fetch(`/api/projects/${slug}/costs`)
      .then((r) => (r.ok ? r.json() : Promise.resolve(null)))
      .then((d: CostSummary | null) => setSummary(d))
      .catch(() => setSummary(null));
  }, [slug, refreshKey]);

  if (!summary) return null;
  return (
    <span style={{ fontSize: '0.85rem', color: '#666' }}>
      ${summary.totalUsd.toFixed(4)} · {summary.totalInputTokens.toLocaleString()} in / {summary.totalOutputTokens.toLocaleString()} out
    </span>
  );
}
