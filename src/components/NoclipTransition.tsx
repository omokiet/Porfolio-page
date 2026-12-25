import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

/** The fall: the hole in the floor, where the visitor last saw it, comes up until there is nothing else. */
export default function NoclipTransition({ hole, onComplete }: { hole: DOMRect; onComplete: () => void }) {
  const { BACKROOMS } = getTranslations(useLanguage().lang);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onComplete, calm ? 350 : 1240);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  const { left, top, width, height } = hole;
  const { innerWidth, innerHeight } = window;
  const to = `translate(${innerWidth / 2 - left - width / 2}px, ${innerHeight / 2 - top - height / 2}px) scale(${2.4 * Math.max(innerWidth / width, innerHeight / height)}) rotate(9deg)`;

  return (
    <div className="falling">
      <div className="below" style={{ left, top, width, height, '--to': to } as CSSProperties} />
      <p role="status" className="sr-only">{BACKROOMS.falling}</p>
    </div>
  );
}
