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
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[95%] md:w-auto"
    >
      <div className="flex items-center gap-2 px-3 py-2 bg-[#1E1E1E]/95 backdrop-blur-md border border-[#2A2A2A]">
        {/* Terminal Core Icon */}
        <a
          href="#hero"
          className="w-9 h-9 flex items-center justify-center bg-[#0A0A0A] text-[#4AF626] border border-[#2A2A2A] hover:border-[#EAEAEA] transition-colors duration-150 group shrink-0"
        >
          <Terminal size={16} />
        </a>

        <div className="h-4 w-[1px] bg-[#2A2A2A] mx-1 shrink-0" />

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
                className={`relative px-4 py-2 text-xs tech-font font-bold tracking-wider uppercase transition-colors duration-150 select-none no-underline ${
                  isHovered || isActive ? 'text-[#EAEAEA]' : 'text-[#8E8E8E] hover:text-[#EAEAEA]'
                }`}
              >
                {/* Sliding background indicator */}
                {(isHovered || isActive) && (
                  <motion.div
                    layoutId="activePill"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute inset-0 bg-[#303030] border border-[#7B95B5]"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="h-4 w-[1px] bg-[#2A2A2A] mx-1 shrink-0" />

        {/* Language Switcher */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setLang('vi')}
            className={`w-7 h-7 flex items-center justify-center text-xs tech-font transition-colors duration-150 cursor-pointer ${
              lang === 'vi'
                ? 'bg-[#303030] text-[#4AF626] border border-[#4AF626]'
                : 'text-[#8E8E8E] border border-transparent hover:text-[#EAEAEA] hover:border-[#2A2A2A]'
            }`}
          >
            VN
          </button>
          <button
            onClick={() => setLang('en')}
            className={`w-7 h-7 flex items-center justify-center text-xs tech-font transition-colors duration-150 cursor-pointer ${
              lang === 'en'
                ? 'bg-[#303030] text-[#4AF626] border border-[#4AF626]'
                : 'text-[#8E8E8E] border border-transparent hover:text-[#EAEAEA] hover:border-[#2A2A2A]'
            }`}
          >
            US
          </button>
        </div>
      </div>
    </motion.header>
  );
}
