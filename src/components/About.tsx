import { TOOLS, getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

export default function About() {
  const { lang } = useLanguage();
  const t = getTranslations(lang);

  return (
    <section id="about" className="skirting py-17 lg:py-24">
      <div className="shell grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <h2>{t.nav.about}</h2>
          {t.about.map((words) => (
            <p key={words} className="mt-4.5 max-w-[34em]">{words}</p>
          ))}
        </div>
        <dl className="grid content-start gap-x-6 gap-y-3.5 sm:grid-cols-[8.5em_1fr]">
          {TOOLS.map((tool) => (
            <div key={tool.en} className="contents">
              <dt className="font-bold max-sm:-mb-3">{tool[lang]}</dt>
              <dd>{tool.list}</dd>
            </div>
          ))}
        </dl>
      </div>
      <dl className="shell mt-14 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:mt-17 lg:grid-cols-[1fr_1fr_0.75fr_1.7fr]">
        {t.papers.map(({ label, text, picture }) => (
          <div key={label}>
            <dt className="font-bold">{label}</dt>
            <dd className="mt-1">
              {text}
              {picture && (
                <a
                  href={picture.src}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 block max-w-[260px] border-4 border-wood bg-rim p-1.5 shadow-[0_14px_18px_-10px_rgb(8_30_23/0.55)] motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
                >
                  <img
                    src={picture.src}
                    alt={picture.alt}
                    width={picture.width}
                    height={picture.height}
                    loading="lazy"
                    className="block h-auto w-full"
                  />
                </a>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
