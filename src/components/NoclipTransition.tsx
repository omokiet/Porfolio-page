import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

interface NoclipTransitionProps {
  onComplete: () => void;
}

export default function NoclipTransition({ onComplete }: NoclipTransitionProps) {
  const { lang } = useLanguage();
  const { BACKROOMS } = getTranslations(lang);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const duration = reduceMotion ? 350 : 1050;
    const timer = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timer);
  }, [onComplete, reduceMotion]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0.2 : 0.18 }}
      className="fixed inset-0 z-[10000] bg-[#0A0A0A] flex flex-col items-center justify-center p-6 select-none overflow-hidden"
    >
      {!reduceMotion && (
        <motion.div
          animate={{
            x: [0, -10, 12, -6, 4, 0],
            y: [0, 6, -8, 12, -4, 0],
            opacity: [0.2, 0.75, 0.35, 0.9, 0.15, 0],
          }}
          transition={{ duration: 1.0, ease: 'easeInOut' }}
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,176,0,0.18) 0px, rgba(255,176,0,0.18) 2px, transparent 2px, transparent 6px)',
          }}
        />
      )}

      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { scale: 1.08, opacity: 0 }}
        animate={reduceMotion ? { opacity: 1 } : { scale: [1.08, 0.96, 0.88], opacity: [0, 1, 1, 0.2] }}
        transition={{ duration: reduceMotion ? 0.25 : 1.0, ease: 'easeIn' }}
        className="relative z-10 flex flex-col items-center gap-3 text-center tech-font"
      >
        <span className="text-[11px] tracking-[0.25em] text-[#FFB000] uppercase">
          ERR_COLLISION_OUT_OF_BOUNDS
        </span>
        <p className="text-lg sm:text-2xl font-bold text-[#EAEAEA] tracking-wider">
          {BACKROOMS.fallingText}
        </p>
        <span className="text-xs text-[#8E8E8E]">
          POS: X 0.00 · Y -999.99 · Z 0.00 → LEVEL 0
        </span>
      </motion.div>
    </motion.div>
  );
}
