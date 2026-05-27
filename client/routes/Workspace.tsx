import { useParams } from 'react-router-dom';

export function Workspace() {
  const { slug } = useParams();
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Workspace: {slug}</h1>
      <p>Tabbed workspace lands in a later chunk.</p>
    </main>
  );
}
