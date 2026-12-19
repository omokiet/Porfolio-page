import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Database, ServerCrash } from 'lucide-react';
import { GithubLogo } from 'phosphor-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

type FilterKey = 'all' | 'infra-sec' | 'web';

const matchesFilter = (category: string, filter: FilterKey) => {
  if (filter === 'all') return true;
  const isInfraSec = category.includes('DevOps') || category.includes('Security');
  return filter === 'infra-sec' ? isInfraSec : !isInfraSec;
};

export default function Projects() {
  const { lang } = useLanguage();
  const { STATIC, PROJECTS_DATA } = getTranslations(lang);
  const [filter, setFilter] = useState<FilterKey>('all');

  const filters: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: 'all', label: STATIC.filterAll, count: PROJECTS_DATA.length },
    { key: 'infra-sec', label: STATIC.filterInfraSec, count: PROJECTS_DATA.filter((p) => matchesFilter(p.category, 'infra-sec')).length },
    { key: 'web', label: STATIC.filterWebAi, count: PROJECTS_DATA.filter((p) => matchesFilter(p.category, 'web')).length },
  ];

  const visibleProjects = PROJECTS_DATA.filter((p) => matchesFilter(p.category, filter));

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
          <h2 className="text-4xl md:text-6xl tracking-tight text-[#EAEAEA] display-font leading-[1.15]">
            {STATIC.projectsTitle1} <br />
            <span className="text-[#7B95B5]">{STATIC.projectsTitle2}</span>
          </h2>
          <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label={STATIC.projectsLabel}>
            {filters.map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.key)}
                  className={`px-3.5 py-2 text-xs tech-font uppercase tracking-wider border transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#303030] text-[#4AF626] border-[#4AF626]'
                      : 'bg-[#1E1E1E] text-[#8E8E8E] border-[#2A2A2A] hover:text-[#EAEAEA] hover:border-[#7B95B5]'
                  }`}
                >
                  {item.label} [{item.count}]
                </button>
              );
            })}
          </div>
        </motion.div>

        <div className="flex flex-col gap-20">
          {visibleProjects.map((project, index) => (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className={`flex flex-col ${index % 2 !== 0 ? 'lg:flex-row-reverse' : 'lg:flex-row'} gap-10 lg:gap-16 items-center group`}
            >
              <div className="w-full lg:w-3/5">
                {project.image ? (
                  <div className="border border-[#2A2A2A] bg-[#1E1E1E] group-hover:border-[#EAEAEA] transition-colors duration-200 w-full aspect-[16/10] relative overflow-hidden">
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top opacity-95 group-hover:opacity-100 transition-opacity duration-200"
                    />
                  </div>
                ) : (
                  <div className="border border-[#2A2A2A] bg-[#0A0A0A] group-hover:border-[#7B95B5] transition-colors duration-200 w-full aspect-[16/10] flex flex-col">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2A2A] bg-[#1E1E1E]">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#FF2A2A]" />
                        <span className="w-2.5 h-2.5 bg-[#FFB000]" />
                        <span className="w-2.5 h-2.5 bg-[#4AF626]" />
                      </div>
                      <span
                        className={`ctfd-badge ${
                          project.placeholderMeta?.tone === 'amber' ? 'badge-amber' : 'badge-steel'
                        }`}
                      >
                        {project.placeholderMeta?.label}
                      </span>
                    </div>
                    <div className="flex-1 p-6 md:p-8 flex flex-col justify-center gap-3 tech-font text-xs sm:text-sm">
                      <div className="flex items-center gap-2 text-[#EAEAEA] mb-2">
                        {project.placeholderMeta?.tone === 'amber' ? (
                          <ServerCrash size={16} className="text-[#FFB000] shrink-0" />
                        ) : (
                          <Database size={16} className="text-[#7B95B5] shrink-0" />
                        )}
                        <span className="font-bold uppercase tracking-wider">{project.subtitle}</span>
                      </div>
                      {project.placeholderMeta?.lines.map((line) => (
                        <div key={line} className="text-[#8E8E8E] leading-relaxed">
                          <span className="text-[#4AF626] mr-2">$</span>
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                        {STATIC.completed}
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
