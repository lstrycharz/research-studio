import { useEffect, useState } from 'react';

export function App() {
  const [health, setHealth] = useState<string>('checking…');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { status: string }) => setHealth(d.status))
      .catch((e: Error) => setHealth(`error: ${e.message}`));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Claude Research Studio</h1>
      <p>Server health: <strong>{health}</strong></p>
    </main>
  );
}
