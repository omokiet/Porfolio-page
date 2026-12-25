import { LINKS, getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import NoclipTrigger from './NoclipTrigger';

interface ContactProps {
  onNoclip: (hole: DOMRect) => void;
  onPreloadBackrooms: () => void;
  falling: boolean;
}

export default function Contact({ onNoclip, onPreloadBackrooms, falling }: ContactProps) {
  const t = getTranslations(useLanguage().lang);
  const [user, host] = LINKS.email.split('@');

  return (
    <footer id="contact" className="floor">
      <div className="shell grid items-center gap-12 pt-15 lg:grid-cols-[1fr_512px] lg:pt-21">
        <div className="border-t-7 border-line bg-wall p-7 sm:p-10">
          <h2>{t.nav.contact}</h2>
          <p className="mt-3 max-w-[30em]">{t.contact}</p>
          <p className="mt-6 text-[clamp(1rem,4.3vw,1.3rem)] font-bold">
            <a href={`mailto:${LINKS.email}`}>{user}@<wbr />{host}</a>
          </p>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-bold">
            <a href={LINKS.github} target="_blank" rel="noopener">GitHub</a>
            <a href={LINKS.linkedin} target="_blank" rel="noopener">LinkedIn</a>
            <a href={LINKS.cvDevops} target="_blank" rel="noopener">{t.cvDevops}</a>
            <a href={LINKS.cvBackend} target="_blank" rel="noopener">{t.cvBackend}</a>
          </p>
        </div>
        <NoclipTrigger onTrigger={onNoclip} onPreload={onPreloadBackrooms} falling={falling} />
      </div>
      <div data-stamp="" className="h-28" />
    </footer>
  );
}
