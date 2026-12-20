import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CornerDownRight } from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

interface NoclipTriggerProps {
  onTrigger: () => void;
  onPreload?: () => void;
  disabled?: boolean;
}

export default function NoclipTrigger({ onTrigger, onPreload, disabled = false }: NoclipTriggerProps) {
  const { lang } = useLanguage();
  const { BACKROOMS } = getTranslations(lang);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [charge, setCharge] = useState(0);
  const chargeRef = useRef(0);
  const lastWheelAtRef = useRef(0);
  const triggeredRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onPreload) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onPreload();
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onPreload]);

  useEffect(() => {
    if (disabled) {
      triggeredRef.current = false;
      chargeRef.current = 0;
      return;
    }

    const startDecayLoop = () => {
      if (rafRef.current !== null) return;
      const tick = (now: number) => {
        if (now - lastWheelAtRef.current > 900 && chargeRef.current > 0) {
          chargeRef.current = Math.max(0, chargeRef.current - 1.8);
          setCharge(Math.round(chargeRef.current));
        }
        if (chargeRef.current > 0 && !triggeredRef.current) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    const handleWheel = (e: WheelEvent) => {
      if (triggeredRef.current || e.deltaY <= 0) return;

      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (!atBottom) return;

      lastWheelAtRef.current = performance.now();
      const next = Math.min(100, chargeRef.current + Math.min(e.deltaY, 120) * 0.22);
      chargeRef.current = next;
      setCharge(Math.round(next));

      if (next >= 100) {
        triggeredRef.current = true;
        onTrigger();
        return;
      }
      startDecayLoop();
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [disabled, onTrigger]);

  const handleManualClick = () => {
    if (disabled || triggeredRef.current) return;
    triggeredRef.current = true;
    onPreload?.();
    onTrigger();
  };

  const displayedCharge = disabled ? 0 : charge;

  return (
    <div
      ref={containerRef}
      className="border border-[#2A2A2A] bg-[#141414] p-4 flex flex-col gap-3 tech-font"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-xs">
          <AlertTriangle size={15} className="text-[#FFB000] shrink-0 mt-0.5 sm:mt-0" />
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] tracking-widest text-[#FFB000] uppercase">
              {BACKROOMS.anomalyTag}
            </span>
            <span className="text-[#8E8E8E]">{BACKROOMS.anomalyMsg}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleManualClick}
          onMouseEnter={() => onPreload?.()}
          onFocus={() => onPreload?.()}
          disabled={disabled}
          className="btn-tactical border-[#FFB000] text-[#FFB000] hover:bg-[#FFB000] hover:text-[#0A0A0A] hover:border-[#FFB000] inline-flex items-center justify-center gap-2 shrink-0 text-xs py-2 px-4"
        >
          <CornerDownRight size={14} />
          <span>[{BACKROOMS.noclipBtn}]</span>
        </button>
      </div>

      <div className="flex items-center gap-3 text-[10px] text-[#8E8E8E] tracking-widest uppercase">
        <span className="shrink-0">{BACKROOMS.chargeLabel}</span>
        <div className="flex-1 h-1.5 bg-[#0A0A0A] border border-[#2A2A2A] overflow-hidden">
          <div
            className="h-full bg-[#FFB000] transition-[width] duration-75"
            style={{ width: `${displayedCharge}%` }}
          />
        </div>
        <span className="w-9 text-right text-[#FFB000]">{displayedCharge}%</span>
      </div>
    </div>
  );
}
