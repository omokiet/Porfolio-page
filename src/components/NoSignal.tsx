import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

/** Shown when the 3D place cannot be reached or drawn. It lives outside the 3D code so it works when that never arrives. */
export default function NoSignal({ onExit }: { onExit: () => void }) {
  const { lang } = useLanguage();
  const { BACKROOMS } = getTranslations(lang);
  return (
    <div data-state="failed" className="fixed inset-0 bg-black text-[#f1ead2] scheme-dark [--focus:#f1ead2] grid place-items-center p-6">
      <div className="max-w-md w-full border-l-4 border-[#d8c37a] bg-[#0b0a06] p-6 flex flex-col gap-4">
        <h1 className="text-2xl font-bold">{BACKROOMS.failedTitle}</h1>
        <p className="text-sm leading-relaxed text-[#cfc6a4]">{BACKROOMS.failed}</p>
        <button
          type="button"
          data-act="leave"
          onClick={onExit}
          className="border border-[#d8c37a]/45 px-3.5 py-2.5 min-h-11 text-left cursor-pointer hover:bg-[#d8c37a]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f1ead2]"
        >
          {BACKROOMS.leave}
        </button>
      </div>
    </div>
  );
}
