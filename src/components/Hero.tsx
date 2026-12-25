import { LINKS, NAME, PROJECTS, getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

// Hung by hand: not one size, not one line, not all at the same moment.
const HUNG = ['row-span-2 mb-4 sm:mb-8', '[animation-delay:0.12s]', 'w-[84%] [animation-delay:0.2s]'];

export default function Hero() {
  const { lang, setLang } = useLanguage();
  const t = getTranslations(lang);
  const other = lang === 'vi' ? 'en' : 'vi';

  return (
    <header className="flex min-h-svh flex-col">
      <nav aria-label={t.nav.label} className="shell flex flex-wrap gap-x-4 py-4 font-medium sm:gap-x-7 sm:py-6">
        {(['projects', 'about', 'contact'] as const).map((id) => (
          <a key={id} href={`#${id}`} className="py-1.5 no-underline hover:underline">
            {t.nav[id]}
          </a>
        ))}
        <button type="button" lang={other} onClick={() => setLang(other)} className="ml-auto cursor-pointer py-1.5 underline-offset-4 hover:underline">
          {t.nav.other}
        </button>
      </nav>

      <div className="shell grid grow content-center items-center gap-x-14 gap-y-7 pt-2 pb-8 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <h1>{NAME}</h1>
          <p className="mt-4 max-w-[31em] text-[1.05rem] lg:mt-5.5 lg:text-[1.15rem]">{t.intro}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6.5 gap-y-3 font-bold lg:mt-7.5">
            <a href="#projects" className="primary">{t.see}</a>
            <a href={LINKS.cvDevops} target="_blank" rel="noopener">{t.cvDevops}</a>
            <a href={LINKS.cvBackend} target="_blank" rel="noopener">{t.cvBackend}</a>
            <a href={`mailto:${LINKS.email}`}>{t.write}</a>
          </div>
        </div>
        <div className="grid grid-cols-[1.62fr_1fr] items-end gap-3.5 [--wood:6px] sm:gap-6.5 sm:[--wood:8px]">
          {PROJECTS.slice(0, 3).map((p, i) => (
            <a key={p.id} href={`#${p.id}`} className={`frame hung ${HUNG[i]}`}>
              <img src={p.picture?.src} alt={p.title} width={1280} height={800} />
            </a>
          ))}
        </div>
      </div>

      <div className="skirting relative flex min-h-[21vh] flex-col lg:min-h-[27vh] lg:justify-center">
        <div className="shell max-lg:pt-4.5 max-lg:text-[0.95rem] lg:grid lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <p className="max-w-[23em] lg:col-start-2">{t.teaser}</p>
        </div>
        <div data-stamp="" className="min-h-18 grow lg:absolute lg:inset-0" />
      </div>
    </header>
  );
}
