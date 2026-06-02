import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function About() {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO } = getTranslations(lang);

  return (
    <section id="about" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-white/5">
      <div className="w-full max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-16 items-start">
        
        {/* Left Column - Sticky */}
        <div className="lg:sticky lg:top-32 flex flex-col gap-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 backdrop-blur-md text-[10px] font-mono tracking-[0.2em] text-sky-400 uppercase mb-6">
              {STATIC.aboutLabel}
            </span>
            <h2 className="text-5xl md:text-6xl font-medium tracking-tighter text-white display-font leading-[1.1]">
              {STATIC.aboutTitle1} <br />
              {STATIC.aboutWith} <span className="text-sky-500 italic">{STATIC.aboutTitle2}</span>
            </h2>
          </motion.div>
        </div>

        {/* Right Column - Bento Grid & Text */}
        <div className="flex flex-col gap-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="double-bezel"
          >
            <div className="double-bezel-inner p-8 md:p-12 text-lg md:text-xl text-zinc-300 font-light leading-relaxed">
              <p className="mb-6">{USER_INFO.about_text}</p>
              <p>
                <strong className="text-white font-medium block mb-2 text-sm uppercase tracking-wider">{STATIC.coreStrengths}</strong>
                <span className="text-sky-400/80 text-base">{USER_INFO.about_strengths.replace('Điểm mạnh:', '').trim()}</span>
              </p>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="double-bezel group cursor-default h-full hover:border-sky-500/30 transition-colors duration-500"
            >
              <div className="double-bezel-inner h-full p-6 flex flex-col justify-between min-h-[160px] relative overflow-hidden group-hover:bg-[#070b14] transition-colors duration-500">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-medium text-sky-500 z-10">{STATIC.educationLbl}</span>
                <span className="text-xl font-medium text-white z-10 leading-tight mt-4 group-hover:text-sky-400 transition-colors duration-500">{USER_INFO.education}</span>
                <ArrowUpRight className="absolute top-6 right-6 text-zinc-700 group-hover:text-sky-400 transition-colors duration-500" size={20} />
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="double-bezel group cursor-default h-full hover:border-sky-500/30 transition-colors duration-500"
            >
              <div className="double-bezel-inner h-full p-6 flex flex-col justify-between min-h-[160px] relative overflow-hidden group-hover:bg-[#070b14] transition-colors duration-500">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-medium text-sky-500 z-10">{STATIC.majorLbl}</span>
                <span className="text-xl font-medium text-white z-10 leading-tight mt-4 group-hover:text-sky-400 transition-colors duration-500">{USER_INFO.major.replace('/', '\n')}</span>
              </div>
            </motion.div>
          </div>
        </div>

      </div>
    </section>
  );
}
