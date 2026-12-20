import { useEffect, useState } from 'react';
import { Award, Download, ExternalLink, LogOut, Terminal, X } from 'lucide-react';
import { GithubLogo } from 'phosphor-react';
import { CONTACT_DATA, getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import { BreakoutGame, PongGame } from './ArcadeGames';
import BreakerPuzzle from './BreakerPuzzle';
import TerminalGame from './TerminalGame';
import type { InteractTarget, LevelId } from './types';

interface InspectModalProps {
  target: InteractTarget;
  lightsStabilized: boolean;
  discoveredCount: number;
  collectedTapesCount: number;
  onBreakerSolved: () => void;
  onWarpLevel: (level: LevelId) => void;
  onClose: (relockPointer: boolean) => void;
  onExitBackrooms: () => void;
}

export default function InspectModal({
  target,
  lightsStabilized,
  discoveredCount,
  collectedTapesCount,
  onBreakerSolved,
  onWarpLevel,
  onClose,
  onExitBackrooms,
}: InspectModalProps) {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO, SKILLS_DATA, TECH_STACK, PROJECTS_DATA, CERTIFICATES_DATA, BACKROOMS } =
    getTranslations(lang);

  const [aboutTab, setAboutTab] = useState<'dossier' | 'terminal'>('dossier');
  const [skillsTab, setSkillsTab] = useState<'skills' | 'breaker'>('skills');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const project =
    target.kind === 'project'
      ? PROJECTS_DATA.find((p) => p.id === target.projectId) ?? PROJECTS_DATA[0]
      : null;

  let headerTitle = '';
  if (target.kind === 'project' && project) {
    headerTitle = project.title;
  } else if (target.kind === 'sreConsole') {
    headerTitle = BACKROOMS.sreZoneTitle;
  } else if (target.kind === 'poolPedestal') {
    headerTitle = BACKROOMS.poolZoneTitle;
  } else if (target.kind === 'arcade') {
    headerTitle = BACKROOMS.arcadeZones[target.game];
  } else if (target.kind === 'breaker') {
    headerTitle = BACKROOMS.breakerZoneTitle;
  } else if (
    target.kind === 'about' ||
    target.kind === 'skills' ||
    target.kind === 'certificates' ||
    target.kind === 'exit'
  ) {
    headerTitle = BACKROOMS.zones[target.kind];
  }

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 tech-font"
      onClick={() => onClose(true)}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] overflow-y-auto bg-[#12120E] border-2 border-[#D4B450] text-[#EAEAEA] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#1B1A12] border-b border-[#D4B450]/40 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4B450]">
            <Terminal size={14} />
            <span>A-SYNC TERMINAL // {headerTitle}</span>
          </div>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="px-2.5 py-1 text-[11px] border border-[#2A2A2A] text-[#EAEAEA] hover:border-[#D4B450] hover:text-[#D4B450] flex items-center gap-1 cursor-pointer"
          >
            <span>{BACKROOMS.closeModal}</span>
            <X size={13} />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5 text-sm">
          {target.kind === 'about' && (
            <>
              <div className="flex gap-2 border-b border-[#2F2D1E] pb-3">
                <button
                  type="button"
                  onClick={() => setAboutTab('dossier')}
                  className={`px-3 py-1.5 text-xs border cursor-pointer ${
                    aboutTab === 'dossier'
                      ? 'border-[#D4B450] bg-[#242113] text-[#D4B450]'
                      : 'border-[#2F2D1E] text-[#8E8E8E]'
                  }`}
                >
                  {BACKROOMS.tabDossier}
                </button>
                <button
                  type="button"
                  onClick={() => setAboutTab('terminal')}
                  className={`px-3 py-1.5 text-xs border cursor-pointer ${
                    aboutTab === 'terminal'
                      ? 'border-[#4AF626] bg-[#10200d] text-[#4AF626]'
                      : 'border-[#2F2D1E] text-[#8E8E8E]'
                  }`}
                >
                  {BACKROOMS.tabTerminal}
                </button>
              </div>

              {aboutTab === 'dossier' ? (
                <>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#D4B450] uppercase tracking-widest">
                      {USER_INFO.role_desc}
                    </span>
                    <h2 className="text-2xl sm:text-3xl display-font text-[#EAEAEA]">
                      {USER_INFO.full_name}
                    </h2>
                  </div>

                  <p className="text-[#CFCFCF] leading-relaxed">{USER_INFO.about_text}</p>
                  <p className="text-[#A8A8A8] leading-relaxed text-xs border-l-2 border-[#D4B450] pl-3">
                    {USER_INFO.about_strengths}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#181710] border border-[#2F2D1E] p-4">
                    <div>
                      <span className="text-[#8E8E8E] block">{STATIC.educationLbl}</span>
                      <span className="text-[#EAEAEA]">{USER_INFO.education}</span>
                    </div>
                    <div>
                      <span className="text-[#8E8E8E] block">{STATIC.majorLbl}</span>
                      <span className="text-[#EAEAEA]">{USER_INFO.major}</span>
                    </div>
                    <div>
                      <span className="text-[#8E8E8E] block">{STATIC.gpaPrefix}</span>
                      <span className="text-[#4AF626] font-bold">{USER_INFO.gpa}</span>
                    </div>
                    <div>
                      <span className="text-[#8E8E8E] block">{STATIC.year}</span>
                      <span className="text-[#EAEAEA]">{USER_INFO.year}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={USER_INFO.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactical border-[#D4B450] text-[#D4B450] hover:bg-[#D4B450] hover:text-[#0A0A0A] inline-flex items-center gap-2"
                    >
                      <Download size={14} />
                      <span>{STATIC.downloadCvDevops}</span>
                    </a>
                    <a
                      href={USER_INFO.cvBackendUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactical border-[#7B95B5] text-[#EAEAEA] hover:bg-[#EAEAEA] hover:text-[#0A0A0A] inline-flex items-center gap-2"
                    >
                      <Download size={14} />
                      <span>{STATIC.downloadCvBackend}</span>
                    </a>
                  </div>
                </>
              ) : (
                <TerminalGame
                  lang={lang}
                  onWarpLevel={(lvl) => {
                    onWarpLevel(lvl);
                    onClose(true);
                  }}
                  onExitBackrooms={onExitBackrooms}
                />
              )}
            </>
          )}

          {target.kind === 'skills' && (
            <>
              <div className="flex gap-2 border-b border-[#2F2D1E] pb-3">
                <button
                  type="button"
                  onClick={() => setSkillsTab('skills')}
                  className={`px-3 py-1.5 text-xs border cursor-pointer ${
                    skillsTab === 'skills'
                      ? 'border-[#4AF626] bg-[#10200d] text-[#4AF626]'
                      : 'border-[#2F2D1E] text-[#8E8E8E]'
                  }`}
                >
                  {BACKROOMS.tabSkills}
                </button>
                <button
                  type="button"
                  onClick={() => setSkillsTab('breaker')}
                  className={`px-3 py-1.5 text-xs border cursor-pointer ${
                    skillsTab === 'breaker'
                      ? 'border-[#FFB000] bg-[#241b0a] text-[#FFB000]'
                      : 'border-[#2F2D1E] text-[#8E8E8E]'
                  }`}
                >
                  {BACKROOMS.tabBreaker} {lightsStabilized ? '✓' : ''}
                </button>
              </div>

              {skillsTab === 'skills' ? (
                <>
                  <div className="grid grid-cols-1 gap-3">
                    {SKILLS_DATA.map((skill) => (
                      <div
                        key={skill.id}
                        className="border border-[#2F2D1E] bg-[#181710] p-4 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#D4B450]">{skill.title}</h3>
                          <span className="text-[10px] text-[#4AF626]">[ONLINE]</span>
                        </div>
                        <p className="text-xs text-[#C2C2C2] leading-relaxed">{skill.description}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {skill.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] px-2 py-0.5 bg-[#0E0E0B] border border-[#2F2D1E] text-[#EAEAEA]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-[#2F2D1E]">
                    <span className="text-xs uppercase tracking-widest text-[#8E8E8E]">
                      {STATIC.techTitle1} {STATIC.techTitle2}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {TECH_STACK.map((tech) => (
                        <span
                          key={tech.slug}
                          className="text-[11px] px-2 py-1 bg-[#181710] border border-[#2F2D1E] text-[#D4B450]"
                        >
                          {tech.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <BreakerPuzzle
                  title={BACKROOMS.breakerTitle}
                  description={BACKROOMS.breakerDesc}
                  solvedText={BACKROOMS.breakerSolved}
                  alreadySolved={lightsStabilized}
                  onSolved={onBreakerSolved}
                />
              )}
            </>
          )}

          {target.kind === 'project' && project && (
            <>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <span className="text-[11px] text-[#D4B450] uppercase tracking-widest">
                    {project.category} · {project.subtitle}
                  </span>
                  <h2 className="text-2xl display-font text-[#EAEAEA] mt-1">{project.title}</h2>
                </div>
                <span
                  className={`ctfd-badge ${
                    project.status === 'completed' ? 'badge-green' : 'badge-amber'
                  }`}
                >
                  {project.status === 'completed' ? STATIC.completed : STATIC.inProgress}
                </span>
              </div>

              {project.image ? (
                <div className="border border-[#2F2D1E] bg-[#0A0A0A] overflow-hidden">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="w-full max-h-64 object-cover"
                  />
                </div>
              ) : (
                project.placeholderMeta && (
                  <div className="border border-[#2F2D1E] bg-[#0D0D09] p-4 flex flex-col gap-1.5 text-xs">
                    <span className="text-[#4AF626] uppercase tracking-widest mb-1">
                      {project.placeholderMeta.label}
                    </span>
                    {project.placeholderMeta.lines.map((line) => (
                      <code key={line} className="text-[#CFCFCF]">
                        {line}
                      </code>
                    ))}
                  </div>
                )
              )}

              <p className="text-[#D2D2D2] leading-relaxed">{project.description}</p>

              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] px-2 py-0.5 bg-[#181710] border border-[#2F2D1E] text-[#D4B450]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-tactical inline-flex items-center gap-2"
                  >
                    <GithubLogo size={14} />
                    <span>GitHub</span>
                  </a>
                )}
                {project.link && (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-tactical border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] hover:border-[#4AF626] inline-flex items-center gap-2"
                  >
                    <ExternalLink size={14} />
                    <span>{STATIC.visitSite}</span>
                  </a>
                )}
              </div>
            </>
          )}

          {target.kind === 'certificates' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CERTIFICATES_DATA.map((cert) => (
                <div
                  key={cert.id}
                  className="border border-[#2F2D1E] bg-[#181710] p-4 flex items-start gap-3"
                >
                  <Award size={16} className="text-[#D4B450] shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-[#EAEAEA]">{cert.title}</span>
                    <span className="text-[11px] text-[#8E8E8E]">
                      {cert.organization} · {cert.year}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {target.kind === 'sreConsole' && (
            <div className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-[#2F2D1E] bg-[#181710] p-4">
                  <span className="text-[#FFB000] block font-bold mb-1">UPTIME_GUARDIAN</span>
                  <span className="text-[#CFCFCF]">2,510 RPS · 99% Test Coverage · Prometheus + Grafana</span>
                </div>
                <div className="border border-[#2F2D1E] bg-[#181710] p-4">
                  <span className="text-[#4AF626] block font-bold mb-1">HEMIS_ETL_PIPELINE</span>
                  <span className="text-[#CFCFCF]">253 PostgreSQL Tables · -35% Report Query Latency</span>
                </div>
              </div>
              <p className="text-[#A8A8A8]">
                {lang === 'vi'
                  ? 'Hành lang ống Level 2 kết nối với Level 37 (Poolrooms) ở cuối đường ống phía Đông.'
                  : 'Level 2 maintenance corridor connects East to Level 37 (Poolrooms).'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onWarpLevel('level37');
                  onClose(true);
                }}
                className="btn-tactical border-[#3DF5C8] text-[#3DF5C8] hover:bg-[#3DF5C8] hover:text-[#0A0A0A] w-fit"
              >
                → {BACKROOMS.levels.level37}
              </button>
            </div>
          )}

          {target.kind === 'poolPedestal' && (
            <div className="flex flex-col gap-4 text-xs">
              <p className="text-[#CFCFCF] text-sm leading-relaxed">
                {lang === 'vi'
                  ? 'Bạn đã tới tầng sâu nhất của Backrooms Sandbox — Level 37 (Poolrooms).'
                  : 'You reached the deepest sector of the Backrooms Sandbox — Level 37 (Poolrooms).'}
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div className="border border-[#2F2D1E] bg-[#181710] p-3">
                  <span className="text-[#8E8E8E] block">{BACKROOMS.discoveredLabel}</span>
                  <span className="text-[#4AF626] font-bold text-base">{discoveredCount}</span>
                </div>
                <div className="border border-[#2F2D1E] bg-[#181710] p-3">
                  <span className="text-[#8E8E8E] block">{BACKROOMS.tapesBtn}</span>
                  <span className="text-[#D4B450] font-bold text-base">{collectedTapesCount}/4</span>
                </div>
                <div className="border border-[#2F2D1E] bg-[#181710] p-3">
                  <span className="text-[#8E8E8E] block">L0 POWER</span>
                  <span className="text-[#3DF5C8] font-bold text-base">
                    {lightsStabilized ? 'SYNCED' : 'FLICKER'}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onWarpLevel('level0');
                    onClose(true);
                  }}
                  className="btn-tactical border-[#D4B450] text-[#D4B450]"
                >
                  ← {BACKROOMS.levels.level0}
                </button>
                <button
                  type="button"
                  onClick={onExitBackrooms}
                  className="btn-tactical border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A]"
                >
                  {BACKROOMS.exitBtn}
                </button>
              </div>
            </div>
          )}

          {target.kind === 'arcade' && (
            <>
              {target.game === 'snake' && (
                <TerminalGame
                  lang={lang}
                  initialMode="snake"
                  onWarpLevel={(lvl) => {
                    onWarpLevel(lvl);
                    onClose(true);
                  }}
                  onExitBackrooms={onExitBackrooms}
                />
              )}
              {target.game === 'pong' && <PongGame lang={lang} />}
              {target.game === 'breakout' && <BreakoutGame lang={lang} />}
            </>
          )}

          {target.kind === 'breaker' && (
            <BreakerPuzzle
              title={BACKROOMS.breakerTitle}
              description={BACKROOMS.breakerDesc}
              solvedText={BACKROOMS.breakerSolved}
              alreadySolved={lightsStabilized}
              onSolved={onBreakerSolved}
            />
          )}

          {target.kind === 'exit' && (
            <>
              <p className="text-[#CFCFCF] leading-relaxed">{STATIC.contactDesc}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CONTACT_DATA.links.map((item) => {
                  const Icon = item.icon;
                  const isExternal = item.url.startsWith('http');
                  return (
                    <a
                      key={item.label}
                      href={item.url}
                      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="border border-[#2F2D1E] bg-[#181710] hover:border-[#4AF626] p-4 flex items-center gap-3 text-xs text-[#EAEAEA] no-underline transition-colors"
                    >
                      <Icon size={16} className="text-[#4AF626] shrink-0" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#2F2D1E] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <span className="text-xs text-[#4AF626]">&gt; {CONTACT_DATA.email}</span>
                <button
                  type="button"
                  onClick={onExitBackrooms}
                  className="btn-tactical border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] hover:border-[#4AF626] inline-flex items-center justify-center gap-2"
                >
                  <LogOut size={14} />
                  <span>{BACKROOMS.exitBtn}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
