import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

export default function Certificates() {
  const { lang } = useLanguage();
  const { STATIC, CERTIFICATES_DATA } = getTranslations(lang);

  return (
    <section id="certificates" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-white/5">
      <div className="w-full max-w-[1000px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-16 items-start">
        
        <div className="lg:sticky lg:top-32 flex flex-col gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-6"
          >
            <span className="inline-block px-4 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 backdrop-blur-md text-[10px] font-mono tracking-[0.2em] text-sky-400 uppercase w-fit">
              {STATIC.certLabel}
            </span>
            <h2 className="text-5xl md:text-6xl font-medium tracking-tighter text-white display-font leading-[1.1]">
              {STATIC.certTitle1} <br />
              <span className="text-sky-500 italic">{STATIC.certTitle2}</span>
            </h2>
          </motion.div>
        </div>

        <div className="flex flex-col border-t border-sky-500/10">
          {CERTIFICATES_DATA.map((cert, index) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col md:flex-row md:items-center justify-between py-8 border-b border-white/5 group hover:px-6 hover:bg-sky-500/5 hover:border-sky-500/20 transition-all duration-500 -mx-6 px-6"
            >
              <div className="flex flex-col gap-2">
                <h3 className="text-xl md:text-2xl font-medium text-zinc-300 group-hover:text-sky-400 transition-colors duration-500 display-font">
                  {cert.title}
                </h3>
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest group-hover:text-sky-500/70 transition-colors duration-500">
                  {cert.organization}
                </span>
              </div>
              <div className="mt-4 md:mt-0">
                <span className="text-sm font-mono text-zinc-600 group-hover:text-sky-400 transition-colors duration-500">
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
