import { useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal } from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

export default function Dock() {
  const { lang, setLang } = useLanguage();
  const { NAV_LINKS } = getTranslations(lang);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[95%] md:w-auto"
    >
      <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#050505]/90 backdrop-blur-2xl border border-sky-500/20 shadow-[0_8px_32px_rgba(0,0,0,0.8),0_0_20px_rgba(14,165,233,0.15)]">
        {/* Terminal Core Icon */}
        <a
          href="#hero"
          className="w-9 h-9 flex items-center justify-center rounded-full bg-white/5 hover:bg-sky-500/20 text-sky-400 border border-white/5 hover:border-sky-500/40 transition-all duration-300 group shrink-0"
        >
          <Terminal size={16} className="group-hover:scale-110 transition-transform duration-300" />
        </a>

        <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />

        {/* Sliding Pill Navigation Links */}
        <nav
          className="flex items-center gap-1 relative"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {NAV_LINKS.map((link, idx) => {
            const isHovered = hoveredIndex === idx;
            const isActive = activeIndex === idx && hoveredIndex === null;

            return (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setHoveredIndex(idx)}
                className={`relative px-4 py-2 text-xs font-mono font-medium tracking-wider uppercase transition-colors duration-300 select-none no-underline ${
                  isHovered || isActive ? 'text-sky-400' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {/* Sliding background pill indicator */}
                {(isHovered || isActive) && (
                  <motion.div
                    layoutId="activePill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-sky-500/15 border border-sky-500/30 shadow-[0_0_12px_rgba(14,165,233,0.25)]"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />

        {/* Language Switcher */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setLang('vi')}
            className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-mono transition-all duration-300 ${
              lang === 'vi'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40 shadow-[0_0_8px_rgba(14,165,233,0.3)]'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
          >
            VN
          </button>
          <button
            onClick={() => setLang('en')}
            className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-mono transition-all duration-300 ${
              lang === 'en'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40 shadow-[0_0_8px_rgba(14,165,233,0.3)]'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
          >
            US
          </button>
        </div>
      </div>
    </motion.header>
  );
}
