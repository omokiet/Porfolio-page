import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Dock from './components/Dock';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Technologies from './components/Technologies';
import Projects from './components/Projects';
import Certificates from './components/Certificates';
import Contact from './components/Contact';
import LetterGlitch from './components/LetterGlitch';
import ClickSpark from './components/ClickSpark';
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
  const savedScrollYRef = useRef(0);

  const preloadBackrooms = useCallback(() => {
    void loadBackrooms();
  }, []);

  const startNoclip = useCallback(() => {
    savedScrollYRef.current = window.scrollY;
    preloadBackrooms();
    setMode('transitioning');
  }, [preloadBackrooms]);

  const finishTransition = useCallback(() => {
    if (window.location.hash !== '#backrooms') {
      window.history.pushState(null, '', '#backrooms');
    }
    setMode('backrooms');
  }, []);

  const exitBackrooms = useCallback(() => {
    if (window.location.hash === '#backrooms') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setMode('portfolio');
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollYRef.current, behavior: 'auto' });
    });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setMode(isBackroomsHash() ? 'backrooms' : 'portfolio');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <LanguageProvider>
      {mode === 'backrooms' ? (
        <Suspense
          fallback={
            <div className="fixed inset-0 bg-[#0A0A0A] text-[#D4B450] tech-font flex items-center justify-center text-xs tracking-widest uppercase">
              LOADING LEVEL 0...
            </div>
          }
        >
          <BackroomsExperience onExit={exitBackrooms} />
        </Suspense>
      ) : (
        <ClickSpark sparkColor="#4AF626" sparkSize={10} sparkRadius={30} sparkCount={10}>
          <div className="w-full min-h-screen bg-[#0A0A0A] text-[#EAEAEA] selection:bg-[#EAEAEA] selection:text-[#0A0A0A] antialiased overflow-x-hidden relative font-mono">
            <LetterGlitch glitchColors={['#4AF626', '#7B95B5', '#1E1E1E', '#303030']} glitchSpeed={60} />

            <div className="ctfd-vignette" />
            <div className="ctfd-noise" />
            <div className="ctfd-scanlines" />

            <Dock />
            <main className="flex flex-col relative z-10 w-full">
              <Hero />
              <About />
              <Skills />
              <Technologies />
              <Projects />
              <Certificates />
            </main>
            <Contact
              onNoclip={startNoclip}
              onPreloadBackrooms={preloadBackrooms}
              noclipDisabled={mode !== 'portfolio'}
            />
          </div>
          {mode === 'transitioning' && <NoclipTransition onComplete={finishTransition} />}
        </ClickSpark>
      )}
    </LanguageProvider>
  );
}

export default App;
