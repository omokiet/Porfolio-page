import { Terminal } from 'lucide-react';
import { getTranslations } from '../constants';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const { lang, setLang } = useLanguage();
  const { NAV_LINKS } = getTranslations(lang);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] md:w-auto"
    >
      <nav className={`flex items-center justify-between md:justify-center gap-6 py-2.5 px-6 transition-all duration-500 ease-out rounded-full border ${
        isScrolled 
          ? 'bg-[#050505]/80 backdrop-blur-2xl border-sky-500/20 shadow-[0_8px_32px_rgba(14,165,233,0.1)]'
          : 'bg-[#050505]/40 backdrop-blur-md border-white/5'
      }`}>
        <div className="flex items-center text-sky-400 mr-2">
          <Terminal size={18} strokeWidth={2.5} />
        </div>
        
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="px-4 py-2 rounded-full text-[11px] font-mono text-zinc-400 hover:text-sky-400 hover:bg-sky-500/10 transition-all duration-300 uppercase tracking-widest"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-1 ml-4 pl-4 border-l border-white/10">
          <button 
            onClick={() => setLang('vi')}
            className={`w-7 h-7 flex items-center justify-center rounded-full text-sm transition-all duration-300 ${lang === 'vi' ? 'bg-sky-500/20 grayscale-0 ring-1 ring-sky-500/50' : 'grayscale opacity-50 hover:opacity-100 hover:bg-white/5'}`}
            title="Tiếng Việt"
          >
            🇻🇳
          </button>
          <button 
            onClick={() => setLang('en')}
            className={`w-7 h-7 flex items-center justify-center rounded-full text-sm transition-all duration-300 ${lang === 'en' ? 'bg-sky-500/20 grayscale-0 ring-1 ring-sky-500/50' : 'grayscale opacity-50 hover:opacity-100 hover:bg-white/5'}`}
            title="English"
          >
            🇺🇸
          </button>
        </div>
      </nav>
    </motion.header>
  );
}
