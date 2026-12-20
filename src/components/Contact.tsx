import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CONTACT_DATA, getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';
import NoclipTrigger from './NoclipTrigger';

interface ContactProps {
  onNoclip?: () => void;
  onPreloadBackrooms?: () => void;
  noclipDisabled?: boolean;
}

export default function Contact({ onNoclip, onPreloadBackrooms, noclipDisabled }: ContactProps) {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO } = getTranslations(lang);
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="w-full py-24 px-6 flex flex-col items-center relative z-10 border-t border-[#2A2A2A]"
    >
      <div className="w-full max-w-[1000px] mx-auto flex flex-col gap-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="flex flex-col gap-6"
        >
          <TerminalBadge text={STATIC.contactLabel} className="w-fit" />
          <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.15]">
            {STATIC.contactTitle1} <br />
            <span className="text-[#7B95B5]">{STATIC.contactTitle2}</span>
          </h2>
          <p className="text-[#8E8E8E] tech-font text-sm md:text-base max-w-xl leading-relaxed">
            {STATIC.contactDesc}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CONTACT_DATA.links.map((item) => {
            const Icon = item.icon;
            const isExternal = item.url.startsWith('http');

            return (
              <a
                key={item.label}
                href={item.url}
                {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="border border-[#2A2A2A] bg-[#1E1E1E] hover:border-[#EAEAEA] p-6 flex items-center justify-between gap-4 transition-colors duration-150 group no-underline"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon size={18} className="text-[#7B95B5] group-hover:text-[#4AF626] transition-colors shrink-0" />
                  <span className="text-sm font-bold text-[#EAEAEA] tech-font uppercase tracking-wider truncate">
                    {item.label}
                  </span>
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-[#8E8E8E] group-hover:text-[#EAEAEA] transition-colors shrink-0"
                />
              </a>
            );
          })}
        </div>

        <div className="pt-8 border-t border-[#2A2A2A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E8E8E] tech-font">
          <span className="ctfd-prompt">{CONTACT_DATA.email}</span>
          <span>
            © {year} {USER_INFO.name}
          </span>
        </div>

        {onNoclip && (
          <NoclipTrigger
            onTrigger={onNoclip}
            onPreload={onPreloadBackrooms}
            disabled={noclipDisabled}
          />
        )}
      </div>
    </footer>
  );
}
