import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Hero from './components/Hero';
import Projects from './components/Projects';
import About from './components/About';
import Contact from './components/Contact';
import DateStamp from './components/DateStamp';
import NoclipTransition from './components/NoclipTransition';
import NoSignal from './components/NoSignal';
import { LanguageProvider } from './context/LanguageContext';

const loadBackrooms = () => import('./backrooms/BackroomsExperience');
// If the connection drops right here, the visitor gets a way back instead of an empty page
const BackroomsExperience = lazy(() => loadBackrooms().catch(() => ({ default: NoSignal })));

type AppMode = 'portfolio' | 'transitioning' | 'backrooms';

function isBackroomsHash(): boolean {
  return typeof window !== 'undefined' && window.location.hash === '#backrooms';
}

function App() {
  const [mode, setMode] = useState<AppMode>(() => (isBackroomsHash() ? 'backrooms' : 'portfolio'));
  const [hole, setHole] = useState<DOMRect | null>(null);
  const savedScrollYRef = useRef(0);
  const restoreScrollRef = useRef(false);

  const preloadBackrooms = useCallback(() => {
    void loadBackrooms();
  }, []);

  const startNoclip = useCallback((from: DOMRect) => {
    savedScrollYRef.current = window.scrollY;
    preloadBackrooms();
    setHole(from);
    setMode('transitioning');
  }, [preloadBackrooms]);

  const finishTransition = useCallback(() => {
    if (window.location.hash !== '#backrooms') {
      window.history.pushState(null, '', '#backrooms');
    }
    setMode('backrooms');
  }, []);

  // Back to where the visitor fell from
  const climbOut = useCallback(() => {
    restoreScrollRef.current = true;
    setMode('portfolio');
  }, []);

  useLayoutEffect(() => {
    if (mode !== 'portfolio' || !restoreScrollRef.current) return;
    restoreScrollRef.current = false;
    window.scrollTo({ top: savedScrollYRef.current, behavior: 'instant' });
  }, [mode]);

  const exitBackrooms = useCallback(() => {
    if (window.location.hash === '#backrooms') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    climbOut();
  }, [climbOut]);

  useEffect(() => {
    const handleHashChange = () => {
      if (isBackroomsHash()) setMode('backrooms');
      else if (mode === 'backrooms') climbOut();
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [mode, climbOut]);

  return (
    <LanguageProvider>
      {mode === 'backrooms' ? (
        <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
          <BackroomsExperience onExit={exitBackrooms} />
        </Suspense>
      ) : (
        <>
          <Hero />
          <main>
            <Projects />
            <About />
          </main>
          <Contact onNoclip={startNoclip} onPreloadBackrooms={preloadBackrooms} falling={mode === 'transitioning'} />
          <DateStamp />
          {mode === 'transitioning' && hole && <NoclipTransition hole={hole} onComplete={finishTransition} />}
        </>
      )}
    </LanguageProvider>
  );
}

export default App;
