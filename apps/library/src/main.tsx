import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArtifactView } from './components/ArtifactView';
import { LibraryPage } from './components/LibraryPage';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import './index.css';
import { useArtifacts } from './lib/use-artifacts';

function App() {
  const { artifacts, create, swap } = useArtifacts();
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const id = hash.match(/^#\/artifact\/(.+)$/)?.[1];
  if (id) return <ArtifactView artifact={artifacts.find((artifact) => artifact.id === id)} />;
  return <LibraryPage artifacts={artifacts} onCreate={create} onSwap={swap} />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
