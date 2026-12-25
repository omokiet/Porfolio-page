import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

interface NoclipTriggerProps {
  onTrigger: (hole: DOMRect) => void;
  onPreload: () => void;
  falling: boolean;
}

/** How hard the visitor has to push, out of 100, before each tile lets go. One of them already has. */
const TILES = [90, 60, 45, 20, 75, 55, 12, 0, 80, 70, 30, 40];

/** The end of the floor. Scrolling on at the bottom of the page breaks it tile by tile. */
export default function NoclipTrigger({ onTrigger, onPreload, falling }: NoclipTriggerProps) {
  const { BACKROOMS: t } = getTranslations(useLanguage().lang);
  const holeRef = useRef<HTMLDivElement>(null);
  const [charge, setCharge] = useState(0);

  const fall = () => holeRef.current && onTrigger(holeRef.current.getBoundingClientRect());

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      onPreload();
      observer.disconnect();
    }, { rootMargin: '200px' });
    observer.observe(holeRef.current!);
    return () => observer.disconnect();
  }, [onPreload]);

  useEffect(() => {
    if (falling) return;
    let push = 0;
    let last = -Infinity;
    let atFloor = false;
    let raf = 0;

    const mend = (now: number) => {
      if (now - last > 900) {
        push = Math.max(0, push - 1.8);
        setCharge(push);
      }
      raf = push > 0 ? requestAnimationFrame(mend) : 0;
    };

    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      const since = now - last;
      last = now;
      // Only a push that begins on the floor counts, not the tail of the scroll that led there.
      if (since > 200) atFloor = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (!atFloor || e.deltaY <= 0) return;
      // However fast the wheel, it takes about a second: time to see the tiles go, and to stop.
      push = Math.min(100, push + Math.min(26, e.deltaY * 0.22, since * 0.1));
      setCharge(push);
      if (push >= 100) onTrigger(holeRef.current!.getBoundingClientRect());
      else if (!raf) raf = requestAnimationFrame(mend);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(raf);
    };
  }, [falling, onTrigger]);

  return (
    <div className="@container mx-auto w-full max-w-128">
      <div ref={holeRef} className="hole below" aria-hidden="true">
        <div>
          {TILES.map((at, i) => (
            <i
              key={i}
              data-gone={falling || charge >= at ? '' : undefined}
              style={{ '--turn': `${((i * 37) % 50) - 25}deg`, transitionDelay: falling ? `${at * 2}ms` : undefined } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t-7 border-line bg-wall px-7 py-6">
        <div>
          <h3>{t.floor}</h3>
          <p className="mt-1">{t.below}</p>
        </div>
        <button type="button" onClick={fall} onMouseEnter={onPreload} onFocus={onPreload} disabled={falling} className="primary">
          {t.fall}
        </button>
      </div>
    </div>
  );
}
