import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { GithubLogo } from 'phosphor-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

export default function Projects() {
  const { lang } = useLanguage();
  const { STATIC, PROJECTS_DATA } = getTranslations(lang);

  return (
    <section id="projects" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-white/5">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-16">
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          <TerminalBadge text={STATIC.projectsLabel} className="w-fit" />
          <h2 className="text-5xl md:text-6xl font-medium tracking-tighter text-white display-font leading-[1.1]">
            {STATIC.projectsTitle1} <br />
            <span className="text-sky-500 italic">{STATIC.projectsTitle2}</span>
          </h2>
        </motion.div>

        <div className="flex flex-col gap-24">
          {PROJECTS_DATA.map((project, index) => (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col ${index % 2 !== 0 ? 'lg:flex-row-reverse' : 'lg:flex-row'} gap-12 lg:gap-24 items-center group`}
            >
              <div className="w-full lg:w-3/5">
                <div className="double-bezel overflow-hidden hover:border-sky-500/30 transition-colors duration-500">
                  <div className="double-bezel-inner w-full aspect-[4/3] relative overflow-hidden">
                    <img
                      src={project.image}
                      alt={project.title}
                      className="w-full h-full object-cover grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)] mix-blend-luminosity"
                    />
                    <div className="absolute inset-0 border border-white/5 rounded-[calc(2rem-6px)] pointer-events-none group-hover:border-sky-500/20 transition-colors duration-500" />
                  </div>
                </div>
              </div>
              
              <div className="w-full lg:w-2/5 flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xs font-mono text-sky-400/80 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="text-sky-500 font-bold">&gt;_</span>
                      {project.category}
                    </span>
                    {project.status === 'in-progress' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-sky-500/30 bg-sky-500/10 backdrop-blur-md text-[10px] font-mono text-sky-300 uppercase tracking-wider font-medium shadow-[0_0_12px_rgba(14,165,233,0.15)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                        {STATIC.inProgress}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-md text-[10px] font-mono text-emerald-400 uppercase tracking-wider font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {lang === 'vi' ? 'Đã hoàn thành' : 'Completed'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-3xl md:text-4xl font-semibold tracking-tight text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-sky-400 group-hover:to-blue-500 transition-all duration-300 display-font leading-tight">
                    {project.title}
                  </h3>
                </div>
                
                <p className="text-zinc-400 font-light leading-relaxed text-lg group-hover:text-zinc-300 transition-colors duration-500">
                  {project.description}
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {project.tags.map(tag => (
                    <span key={tag} className="px-3.5 py-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 text-[10px] uppercase font-mono tracking-wider text-sky-400 font-medium whitespace-nowrap">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex items-center gap-4 pt-4">
                  {project.github && project.github !== '#' && (
                    <a href={project.github} target="_blank" rel="noreferrer" className="group/btn inline-flex items-center justify-center p-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-500 active:scale-[0.98]">
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white">
                        <GithubLogo size={20} />
                      </div>
                    </a>
                  )}
                  {project.link && project.link !== '#' && (
                    <a href={project.link} target="_blank" rel="noreferrer" className="group/btn inline-flex items-center justify-center p-1.5 rounded-full bg-white text-black transition-all duration-500 active:scale-[0.98]">
                      <span className="px-6 font-medium text-sm">{STATIC.visitSite}</span>
                      <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center group-hover/btn:scale-105 transition-transform duration-500">
                        <ArrowUpRight size={16} />
                      </div>
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
