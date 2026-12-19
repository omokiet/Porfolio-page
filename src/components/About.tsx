import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

export default function About() {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO } = getTranslations(lang);

  return (
    <section id="about" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-[#2A2A2A]">
      <div className="w-full max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-16 items-start">
        
        {/* Left Column - Sticky */}
        <div className="lg:sticky lg:top-32 flex flex-col gap-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <div className="mb-6">
              <TerminalBadge text={STATIC.aboutLabel} />
            </div>
            <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.05]">
              {STATIC.aboutTitle1} <br />
              {STATIC.aboutWith} <span className="text-[#7B95B5]">{STATIC.aboutTitle2}</span>
            </h2>
          </motion.div>
        </div>

        {/* Right Column - Tactical Cards & Text */}
        <div className="flex flex-col gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="border border-[#2A2A2A] bg-[#1E1E1E] hover:border-[#7B95B5] transition-colors duration-150 p-8 md:p-10 text-base md:text-lg text-[#EAEAEA] tech-font leading-relaxed"
          >
            <p className="mb-6">{USER_INFO.about_text}</p>
            <p>
              <strong className="text-[#EAEAEA] font-bold block mb-2 text-xs tech-font uppercase tracking-wider">{STATIC.coreStrengths}</strong>
              <span className="text-[#8E8E8E] text-sm">{USER_INFO.about_strengths.replace('Điểm mạnh:', '').trim()}</span>
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <motion.div 
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, delay: 0.05, ease: "easeOut" }}
              className="border border-[#2A2A2A] bg-[#1E1E1E] hover:border-[#EAEAEA] transition-colors duration-150 group cursor-default h-full p-6 flex flex-col justify-between min-h-[150px] relative"
            >
              <span className="ctfd-eyebrow !m-0 text-[#7B95B5]">{STATIC.educationLbl}</span>
              <span className="text-lg font-bold text-[#EAEAEA] leading-tight mt-4 group-hover:text-[#7B95B5] transition-colors duration-150">{USER_INFO.education}</span>
              <ArrowUpRight className="absolute top-6 right-6 text-[#8E8E8E] group-hover:text-[#EAEAEA] transition-colors duration-150" size={18} />
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
              className="border border-[#2A2A2A] bg-[#1E1E1E] hover:border-[#EAEAEA] transition-colors duration-150 group cursor-default h-full p-6 flex flex-col justify-between min-h-[150px] relative"
            >
              <span className="ctfd-eyebrow !m-0 text-[#7B95B5]">{STATIC.majorLbl}</span>
              <span className="text-lg font-bold text-[#EAEAEA] leading-tight mt-4 group-hover:text-[#7B95B5] transition-colors duration-150">{USER_INFO.major.replace('/', '\n')}</span>
            </motion.div>
          </div>
        </div>

      </div>
    </section>
  );
}
