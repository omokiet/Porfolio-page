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
import { LanguageProvider } from './context/LanguageContext';

function App() {
  return (
    <LanguageProvider>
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
          <Contact />
        </div>
      </ClickSpark>
    </LanguageProvider>
  );
}

export default App;
