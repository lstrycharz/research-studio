import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Welcome } from './routes/Welcome';
import { Settings } from './routes/Settings';
import { Workspace } from './routes/Workspace';

export function App() {
  return (
    <BrowserRouter>
      <nav style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid #eee' }}>
        <Link to="/" style={{ marginRight: '1rem' }}>Home</Link>
        <Link to="/settings">Settings</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/p/:slug" element={<Workspace />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </BrowserRouter>
  );
}
