import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

export default function Skills() {
  const { lang } = useLanguage();
  const { STATIC, SKILLS_DATA } = getTranslations(lang);

  return (
    <section id="skills" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-white/5">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-16">
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          <span className="inline-block px-4 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 backdrop-blur-md text-[10px] font-mono tracking-[0.2em] text-sky-400 uppercase w-fit">
            {STATIC.skillsLabel}
          </span>
          <h2 className="text-5xl md:text-6xl font-medium tracking-tighter text-white display-font leading-[1.1]">
            {STATIC.skillsTitle1} <br />
            <span className="text-sky-500 italic">{STATIC.skillsTitle2}</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SKILLS_DATA.map((skill, index) => {
            const Icon = skill.icon;
            return (
              <motion.div
                key={skill.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 1, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="double-bezel group h-full hover:border-sky-500/30 transition-colors duration-500"
              >
                <div className="double-bezel-inner flex flex-col h-full p-8 md:p-10 relative overflow-hidden group-hover:bg-[#070b14] transition-colors duration-500">
                  <div className="text-white group-hover:text-sky-400 mb-12 relative z-10 group-hover:scale-110 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <Icon size={28} strokeWidth={1} />
                  </div>
                  
                  <h3 className="text-xl font-medium text-white group-hover:text-sky-400 transition-colors duration-500 mb-4 relative z-10">
                    {skill.title}
                  </h3>
                  
                  <p className="text-zinc-400 text-sm leading-relaxed mb-8 font-light flex-grow relative z-10">
                    {skill.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-3 mt-auto relative z-10 pb-2">
                    {skill.tags.map(tag => (
                      <span 
                        key={tag} 
                        className="px-3.5 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 text-[10px] uppercase font-mono tracking-wider text-sky-400 font-medium whitespace-nowrap"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
        
      </div>
    </section>
  );
}
