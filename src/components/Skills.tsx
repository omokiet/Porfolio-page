import { motion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

export default function Skills() {
  const { lang } = useLanguage();
  const { STATIC, SKILLS_DATA } = getTranslations(lang);

  return (
    <section id="skills" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-[#2A2A2A]">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-16">
        
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex flex-col gap-6"
        >
          <TerminalBadge text={STATIC.skillsLabel} className="w-fit" />
          <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.15]">
            {STATIC.skillsTitle1} <br />
            <span className="text-[#7B95B5]">{STATIC.skillsTitle2}</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SKILLS_DATA.map((skill, index) => {
            const Icon = skill.icon;
            return (
              <motion.div
                key={skill.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
                className={`border border-[#2A2A2A] bg-[#1E1E1E] hover:border-[#7B95B5] transition-colors duration-150 group flex flex-col h-full p-8 ${
                  skill.id === 5 ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className="text-[#7B95B5] group-hover:text-[#4AF626] mb-8 transition-colors duration-150">
                  <Icon size={26} strokeWidth={1.25} />
                </div>
                
                <h3 className="text-xl text-[#EAEAEA] group-hover:text-[#7B95B5] transition-colors duration-150 mb-4 display-font">
                  {skill.title}
                </h3>
                
                <p className="text-[#8E8E8E] text-sm leading-relaxed mb-8 flex-grow tech-font">
                  {skill.description}
                </p>
                
                <div className="flex flex-wrap gap-2 mt-auto">
                  {skill.tags.map(tag => (
                    <span 
                      key={tag} 
                      className="ctfd-badge badge-steel whitespace-nowrap"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
        
      </div>
    </section>
  );
}
