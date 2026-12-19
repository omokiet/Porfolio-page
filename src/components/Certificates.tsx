import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

export default function Certificates() {
  const { lang } = useLanguage();
  const { STATIC, CERTIFICATES_DATA } = getTranslations(lang);

  return (
    <section id="certificates" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-[#2A2A2A]">
      <div className="w-full max-w-[1000px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-16 items-start">
        
        <div className="lg:sticky lg:top-32 flex flex-col gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col gap-6"
          >
            <TerminalBadge text={STATIC.certLabel} className="w-fit" />
            <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.05]">
              {STATIC.certTitle1} <br />
              <span className="text-[#7B95B5]">{STATIC.certTitle2}</span>
            </h2>
          </motion.div>
        </div>

        <div className="flex flex-col border-t border-[#2A2A2A]">
          {CERTIFICATES_DATA.map((cert, index) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.35, delay: index * 0.03, ease: "easeOut" }}
              className="flex flex-col md:flex-row md:items-center justify-between py-6 border-b border-[#2A2A2A] group hover:bg-[#1E1E1E] hover:border-[#7B95B5] transition-colors duration-150 px-4"
            >
              <div className="flex flex-col gap-2">
                <h3 className="text-lg md:text-xl text-[#EAEAEA] group-hover:text-[#7B95B5] transition-colors duration-150 display-font">
                  {cert.title}
                </h3>
                <span className="ctfd-eyebrow !m-0 group-hover:text-[#EAEAEA] transition-colors duration-150">
                  {cert.organization}
                </span>
              </div>
              <div className="mt-3 md:mt-0">
                <span className="ctfd-badge">
                  {cert.year}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
