import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal } from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

const SECTION_IDS = ['about', 'skills', 'projects', 'certificates'];

export default function Dock() {
  const { lang, setLang } = useLanguage();
  const { NAV_LINKS } = getTranslations(lang);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const sections = SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          const idx = SECTION_IDS.indexOf(visible[0].target.id);
          if (idx !== -1) setActiveIndex(idx);
        } else if (window.scrollY < 200) {
          setActiveIndex(null);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0, 0.25, 0.5] }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-1.5rem)] sm:w-auto max-w-full"
    >
      <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-[#1E1E1E]/95 backdrop-blur-md border border-[#2A2A2A] overflow-x-auto">
        <a
          href="#hero"
          aria-label={lang === 'vi' ? 'Trang chủ' : 'Home'}
          onClick={() => setActiveIndex(null)}
          className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#0A0A0A] text-[#4AF626] border border-[#2A2A2A] hover:border-[#EAEAEA] transition-colors duration-150 group shrink-0"
        >
          <Terminal size={16} />
        </a>

        <div className="hidden sm:block h-4 w-[1px] bg-[#2A2A2A] mx-1 shrink-0" />

        <nav
          aria-label={lang === 'vi' ? 'Điều hướng chính' : 'Main navigation'}
          className="flex items-center sm:gap-1 relative min-w-0 -my-1 py-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {NAV_LINKS.map((link, idx) => {
            const isHovered = hoveredIndex === idx;
            const isActive = activeIndex === idx && hoveredIndex === null;

            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={activeIndex === idx ? 'location' : undefined}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setHoveredIndex(idx)}
                className={`relative px-1 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs tech-font font-bold tracking-normal sm:tracking-wider uppercase transition-colors duration-150 select-none no-underline whitespace-nowrap shrink-0 ${
                  isHovered || isActive ? 'text-[#EAEAEA]' : 'text-[#8E8E8E] hover:text-[#EAEAEA]'
                }`}
              >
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

        <div className="hidden sm:block h-4 w-[1px] bg-[#2A2A2A] mx-1 shrink-0" />

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" role="group" aria-label={lang === 'vi' ? 'Chọn ngôn ngữ' : 'Language selector'}>
          <button
            type="button"
            onClick={() => setLang('vi')}
            aria-label="Tiếng Việt"
            aria-pressed={lang === 'vi'}
            className={`w-7 h-7 flex items-center justify-center text-[10px] sm:text-xs tech-font transition-colors duration-150 cursor-pointer ${
              lang === 'vi'
                ? 'bg-[#303030] text-[#4AF626] border border-[#4AF626]'
                : 'text-[#8E8E8E] border border-transparent hover:text-[#EAEAEA] hover:border-[#2A2A2A]'
            }`}
          >
            VN
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-label="English"
            aria-pressed={lang === 'en'}
            className={`w-7 h-7 flex items-center justify-center text-[10px] sm:text-xs tech-font transition-colors duration-150 cursor-pointer ${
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
