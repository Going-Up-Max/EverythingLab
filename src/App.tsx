import { Suspense, lazy } from 'react';
import { useFocusOnNavigate, useLocation } from './lib/router';
import { Shell } from './components/Layout';
import { Spinner } from './components/controls';
import { ErrorBoundary } from './components/ErrorBoundary';
import Home from './pages/Home';

const ExperiencePage = lazy(() => import('./pages/ExperiencePage'));
const Explore = lazy(() => import('./pages/Explore').then((m) => ({ default: m.ExplorePage })));
const Experiments = lazy(() => import('./pages/Explore').then((m) => ({ default: m.ExperimentsPage })));
const Category = lazy(() => import('./pages/Explore').then((m) => ({ default: m.CategoryPage })));
const Discoveries = lazy(() => import('./pages/Discoveries').then((m) => ({ default: m.DiscoveriesPage })));
const FactPage = lazy(() => import('./pages/Discoveries').then((m) => ({ default: m.FactPage })));
const BrainGames = lazy(() => import('./pages/BrainGames'));
const Favorites = lazy(() => import('./pages/Favorites'));
const About = lazy(() => import('./pages/About'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Routes({ path }: { path: string }) {
  const seg = path.split('/').filter(Boolean);
  if (seg.length === 0) return <Home />;
  if (seg[0] === 'lab' && seg[1]) return <ExperiencePage id={seg[1]} />;
  if (seg[0] === 'explore') return seg[1] ? <Category id={seg[1]} /> : <Explore />;
  if (seg[0] === 'experiments') return <Experiments />;
  if (seg[0] === 'discoveries') return seg[1] ? <FactPage id={seg[1]} /> : <Discoveries />;
  if (seg[0] === 'brain-games') return <BrainGames />;
  if (seg[0] === 'favorites') return <Favorites />;
  if (seg[0] === 'about') return <About />;
  if (seg[0] === 'search') return <SearchPage />;
  return <NotFound />;
}

export default function App() {
  const { path } = useLocation();
  useFocusOnNavigate(path);
  return (
    <Shell>
      <ErrorBoundary resetKey={path}>
        <Suspense fallback={<Spinner />}><div key={path}><Routes path={path} /></div></Suspense>
      </ErrorBoundary>
    </Shell>
  );
}
