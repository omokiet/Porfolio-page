import { PROJECTS, getTranslations } from '../constants';
import type { Project } from '../constants';
import { useLanguage } from '../context/LanguageContext';

const HUNG = PROJECTS.filter((p) => p.picture);
const LISTED = PROJECTS.filter((p) => !p.picture);

function Picture({ project }: { project: Project }) {
  const { lang } = useLanguage();
  return (
    <div className="frame">
      <img src={project.picture?.src} alt={project.picture?.[lang]} width={1280} height={800} loading="lazy" />
    </div>
  );
}

function Links({ project }: { project: Project }) {
  const t = getTranslations(useLanguage().lang);
  if (!project.source) return null;
  return (
    <p className="mt-3 flex flex-wrap gap-x-5.5 font-bold">
      <a href={project.source} target="_blank" rel="noopener" aria-label={`${t.source}: ${project.title}`}>{t.source}</a>
      {project.download && (
        <a href={project.download} target="_blank" rel="noopener" aria-label={`${t.download}: ${project.title}`}>{t.download}</a>
      )}
    </p>
  );
}

function Words({ project }: { project: Project }) {
  const { lang } = useLanguage();
  return (
    <div className="max-w-[34em]">
      <h3>{project.title}</h3>
      <p className="mt-2.5">{project[lang]}</p>
      <p className="mt-2.5 text-[0.95rem] text-soft">{project.tools}</p>
      <Links project={project} />
    </div>
  );
}

export default function Projects() {
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const [first, ...others] = HUNG;

  return (
    <section id="projects" className="shell py-17 lg:pt-26 lg:pb-24">
      <h2>{t.nav.projects}</h2>

      <article id={first.id} className="mt-8 grid scroll-mt-8 items-center gap-x-13 gap-y-6 lg:mt-11 lg:grid-cols-[1.55fr_1fr]">
        <Picture project={first} />
        <Words project={first} />
      </article>

      <div className="mt-14 grid gap-x-13 gap-y-14 md:grid-cols-2 lg:mt-19">
        {others.slice(0, 2).map((p) => (
          <article key={p.id} id={p.id} className="flex scroll-mt-8 flex-col gap-6">
            <Picture project={p} />
            <Words project={p} />
          </article>
        ))}
      </div>

      <div className="mt-14 grid gap-x-13 gap-y-14 lg:mt-19 lg:grid-cols-2">
        {others.slice(2).map((p) => (
          <article key={p.id} id={p.id} className="grid scroll-mt-8 items-start gap-6 sm:grid-cols-[230px_1fr] sm:[--wood:7px]">
            <Picture project={p} />
            <Words project={p} />
          </article>
        ))}
      </div>

      <ul className="mt-16 border-t-7 border-line lg:mt-21">
        {LISTED.map((p) => (
          <li key={p.id} id={p.id} className="grid gap-x-8 gap-y-1.5 border-b border-ink/22 py-5 lg:grid-cols-[1.3fr_2fr_1fr]">
            <h3 className="text-[1.0625rem] leading-relaxed tracking-normal">
              {p.title}
              {p.ongoing && <span className="font-normal text-soft">, {t.ongoing}</span>}
            </h3>
            <div>
              <p>{p[lang]}</p>
              <Links project={p} />
            </div>
            <p className="text-[0.95rem] text-soft">{p.tools}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
