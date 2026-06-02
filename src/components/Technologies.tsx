import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

export default function Technologies() {
  const { lang } = useLanguage();
  const { STATIC, TECH_STACK } = getTranslations(lang);

  return (
    <section className="w-full py-32 px-6 border-t border-white/5 bg-[#050505]">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-16">
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-6"
        >
          <span className="inline-block px-4 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 backdrop-blur-md text-[10px] font-mono tracking-[0.2em] text-sky-400 uppercase w-fit">
            {STATIC.techLabel}
          </span>
          <h2 className="text-4xl md:text-6xl font-medium tracking-tighter text-white display-font text-center">
            {STATIC.techTitle1} <span className="text-sky-500 italic">{STATIC.techTitle2}</span>
          </h2>
          <p className="text-zinc-500 max-w-lg font-light text-lg text-center">
            {STATIC.techDesc}
          </p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto">
          {TECH_STACK.map((tech, index) => (
            <motion.div
              key={tech.name}
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}
              className="double-bezel group hover:border-sky-500/30 transition-colors duration-500"
            >
              <div className="double-bezel-inner flex items-center gap-3 px-5 py-3 hover:bg-[#070b14] transition-colors duration-500 cursor-default">
                <div className="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity duration-500 grayscale group-hover:grayscale-0">
                  <img
                    src={`https://cdn.simpleicons.org/${tech.slug}/0ea5e9`}
                    alt={tech.name}
                    className="w-full h-full object-contain brightness-200 group-hover:brightness-100 transition-all duration-500"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <span className="text-sm font-mono tracking-wide text-zinc-400 group-hover:text-sky-400 transition-colors duration-500">
                  {tech.name}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
