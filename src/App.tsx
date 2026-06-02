import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Technologies from './components/Technologies';
import Projects from './components/Projects';
import Certificates from './components/Certificates';
import { LanguageProvider } from './context/LanguageContext';

function App() {
  return (
    <LanguageProvider>
      <div className="w-full min-h-screen bg-[#050505] text-[#f4f4f5] selection:bg-white selection:text-black antialiased overflow-x-hidden relative font-sans">
        {/* Premium Noise Overlay */}
        <div 
          className="fixed inset-0 pointer-events-none z-50 opacity-[0.04]" 
          style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} 
        />
        
        {/* Subtle Ethereal Gradients */}
        <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] bg-zinc-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-zinc-600/10 rounded-full blur-[120px] pointer-events-none" />

        <Header />
        <main className="flex flex-col relative z-10 w-full">
          <Hero />
          <About />
          <Skills />
          <Technologies />
          <Projects />
          <Certificates />
        </main>
      </div>
    </LanguageProvider>
  );
}

export default App;
