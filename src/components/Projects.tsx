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
    <section id="projects" className="w-full py-32 px-6 flex flex-col items-center relative z-10 border-t border-[#2A2A2A]">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-16">
        
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex flex-col gap-6"
        >
          <TerminalBadge text={STATIC.projectsLabel} className="w-fit" />
          <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.05]">
            {STATIC.projectsTitle1} <br />
            <span className="text-[#7B95B5]">{STATIC.projectsTitle2}</span>
          </h2>
        </motion.div>

        <div className="flex flex-col gap-20">
          {PROJECTS_DATA.map((project, index) => (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className={`flex flex-col ${index % 2 !== 0 ? 'lg:flex-row-reverse' : 'lg:flex-row'} gap-10 lg:gap-16 items-center group`}
            >
              <div className="w-full lg:w-3/5">
                <div className="border border-[#2A2A2A] bg-[#1E1E1E] group-hover:border-[#EAEAEA] transition-colors duration-200 w-full aspect-[4/3] relative overflow-hidden">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="w-full h-full object-cover grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300"
                  />
                </div>
              </div>
              
              <div className="w-full lg:w-2/5 flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="ctfd-prompt text-xs uppercase tracking-widest">
                      {project.category}
                    </span>
                    {project.status === 'in-progress' ? (
                      <span className="ctfd-badge badge-amber !inline-flex items-center gap-1.5">
                        <span className="ctfd-status warn" />
                        {STATIC.inProgress}
                      </span>
                    ) : (
                      <span className="ctfd-badge badge-green !inline-flex items-center gap-1.5">
                        <span className="ctfd-status online" />
                        {lang === 'vi' ? 'Đã hoàn thành' : 'Completed'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-3xl md:text-4xl text-[#EAEAEA] group-hover:text-[#7B95B5] transition-colors duration-150 display-font leading-tight">
                    {project.title}
                  </h3>
                </div>
                
                <p className="text-[#8E8E8E] tech-font leading-relaxed text-sm md:text-base group-hover:text-[#EAEAEA] transition-colors duration-150">
                  {project.description}
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {project.tags.map(tag => (
                    <span key={tag} className="ctfd-badge badge-steel whitespace-nowrap">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex items-center gap-3 pt-2">
                  {project.github && project.github !== '#' && (
                    <a href={project.github} target="_blank" rel="noreferrer" className="btn-tactical !inline-flex items-center gap-2">
                      <GithubLogo size={16} />
                      <span>GitHub</span>
                    </a>
                  )}
                  {project.link && project.link !== '#' && (
                    <a href={project.link} target="_blank" rel="noreferrer" className="btn-tactical btn-primary !inline-flex items-center gap-2">
                      <span>{STATIC.visitSite}</span>
                      <ArrowUpRight size={16} />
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
