import { useEffect, useMemo, useState } from 'react';
import type {
  DiversityLevel,
  Model,
  ProviderId,
  Role,
  RoleConfig,
  Settings as SettingsType,
} from '@shared/types';

const PROVIDERS: ProviderId[] = ['anthropic', 'google', 'openrouter'];

type ModelMap = Record<ProviderId, Model[]>;

function isDegenerate(s: SettingsType): boolean {
  if (!s.roles) return false;
  return (
    s.roles.thinker.provider === s.roles.critic.provider &&
    s.roles.thinker.model === s.roles.critic.model
  );
}

function diversityOf(s: SettingsType): DiversityLevel | null {
  if (!s.roles) return null;
  if (isDegenerate(s)) return 'red';
  if (s.roles.thinker.provider !== s.roles.critic.provider) return 'green';
  return 'amber';
}

function defaultRole(provider: ProviderId, models: ModelMap): RoleConfig {
  return { provider, model: models[provider][0]?.id ?? '' };
}

const badgeColor: Record<DiversityLevel, string> = {
  green: '#16a34a',
  amber: '#d97706',
  red: '#dc2626',
};

const badgeLabel: Record<DiversityLevel, string> = {
  green: 'Different providers — strong Critic independence',
  amber: 'Same provider, different models — partial Critic independence',
  red: 'Same provider AND model — Critic is contaminated, save blocked',
};

export function Settings() {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [models, setModels] = useState<ModelMap | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/settings').then((r) => r.json() as Promise<SettingsType>),
      fetch('/api/models').then((r) => r.json() as Promise<ModelMap>),
    ])
      .then(([s, m]) => {
        setModels(m);
        const initial: SettingsType = {
          keys: s.keys ?? {},
          roles: s.roles ?? {
            thinker: defaultRole('google', m),
            critic: defaultRole('anthropic', m),
          },
        };
        setSettings(initial);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const diversity = useMemo(() => (settings ? diversityOf(settings) : null), [settings]);
  const canSave = settings !== null && diversity !== 'red';

  if (error) return <main style={{ padding: '2rem' }}>Failed to load: {error}</main>;
  if (!settings || !models) return <main style={{ padding: '2rem' }}>Loading…</main>;

  const updateKey = (provider: ProviderId, value: string) =>
    setSettings({ ...settings, keys: { ...settings.keys, [provider]: value || undefined } });

  const updateRole = (role: Role, update: Partial<RoleConfig>) => {
    const current = settings.roles!;
    const nextRole = { ...current[role], ...update };
    // when provider changes, snap to its first model
    if (update.provider && !models[update.provider].some((m) => m.id === nextRole.model)) {
      nextRole.model = models[update.provider][0]?.id ?? '';
    }
    setSettings({ ...settings, roles: { ...current, [role]: nextRole } });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      setSavedAt(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '720px' }}>
      <h1>Settings</h1>

      <section style={{ marginTop: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem' }}>API keys</h2>
        <p style={{ color: '#666', fontSize: '0.9rem' }}>
          Stored locally at <code>~/.config/claude-research-studio/secrets.json</code> with mode 0600.
        </p>
        {PROVIDERS.map((p) => (
          <label key={p} style={{ display: 'block', margin: '0.5rem 0' }}>
            <div style={{ textTransform: 'capitalize', fontWeight: 600 }}>{p}</div>
            <input
              type="password"
              value={settings.keys[p] ?? ''}
              onChange={(e) => updateKey(p, e.target.value)}
              placeholder="paste key…"
              style={{ width: '100%', padding: '0.5rem', fontFamily: 'monospace' }}
            />
          </label>
        ))}
      </section>

      <section style={{ marginTop: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem' }}>Role assignments</h2>
        {(['thinker', 'critic'] as Role[]).map((role) => {
          const cfg = settings.roles![role];
          return (
            <div key={role} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', margin: '0.5rem 0' }}>
              <div style={{ width: '80px', textTransform: 'capitalize', fontWeight: 600 }}>{role}</div>
              <select value={cfg.provider} onChange={(e) => updateRole(role, { provider: e.target.value as ProviderId })}>
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select value={cfg.model} onChange={(e) => updateRole(role, { model: e.target.value })}>
                {models[cfg.provider].map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          );
        })}

        {diversity && (
          <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: badgeColor[diversity] }}>
            ● {badgeLabel[diversity]}
          </div>
        )}
      </section>

      <section style={{ marginTop: '1.5rem' }}>
        <button onClick={save} disabled={!canSave || saving} style={{ padding: '0.5rem 1rem' }}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        {savedAt && !saving && (
          <span style={{ marginLeft: '1rem', color: '#16a34a' }}>Saved.</span>
        )}
        {error && (
          <span style={{ marginLeft: '1rem', color: '#dc2626' }}>Error: {error}</span>
        )}
      </section>
    </main>
  );
}
