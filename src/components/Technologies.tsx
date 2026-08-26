import { useState } from 'react';
import { motion, useAnimationFrame, useMotionValue, useTransform, wrap } from 'framer-motion';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import TerminalBadge from './TerminalBadge';

interface MarqueeRowProps {
  items: Array<{ name: string; slug: string }>;
  direction?: 'left' | 'right';
  speed?: number;
}

function MarqueeRow({ items, direction = 'left', speed = 0.003 }: MarqueeRowProps) {
  const [isHovered, setIsHovered] = useState(false);
  const baseX = useMotionValue(0);

  useAnimationFrame((_, delta) => {
    // Smoothly scale speed when hovered: 0.0006 (slow mo) vs 0.003 (normal)
    const currentSpeed = isHovered ? speed * 0.2 : speed;
    const moveBy = (direction === 'left' ? -1 : 1) * currentSpeed * delta;
    baseX.set(baseX.get() + moveBy);
  });

  // Wrap around seamlessly using framer-motion wrap
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  // Repeat items x4 for seamless infinite looping
  const repeatedItems = [...items, ...items, ...items, ...items];

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="flex overflow-hidden select-none w-full"
    >
      <motion.div style={{ x }} className="flex items-center gap-4 shrink-0">
        {repeatedItems.map((tech, idx) => (
          <div
            key={`${tech.name}-${idx}`}
            className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/5 hover:border-sky-500/30 hover:bg-sky-500/10 transition-all duration-300 group/card cursor-pointer shrink-0"
          >
            <img
              src={`https://cdn.simpleicons.org/${tech.slug}/0ea5e9`}
              alt={tech.name}
              className="w-5 h-5 object-contain group-hover/card:scale-110 transition-transform duration-300"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="text-sm font-mono text-zinc-300 group-hover/card:text-sky-400 transition-colors duration-300">
              {tech.name}
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export default function Technologies() {
  const { lang } = useLanguage();
  const { STATIC, TECH_STACK } = getTranslations(lang);

  const row1 = TECH_STACK.slice(0, 10);
  const row2 = TECH_STACK.slice(10);

  return (
    <section className="w-full py-28 px-6 border-t border-white/5 bg-[#050505] relative overflow-hidden">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col items-center gap-16 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-6"
        >
          <TerminalBadge text={STATIC.techLabel} />
          <h2 className="text-4xl md:text-6xl font-medium tracking-tighter text-white display-font text-center">
            {STATIC.techTitle1} <span className="text-sky-500 italic">{STATIC.techTitle2}</span>
          </h2>
          <p className="text-zinc-500 max-w-lg font-light text-lg text-center">
            {STATIC.techDesc}
          </p>
        </motion.div>

        {/* LogoWall Marquee Stage */}
        <div className="w-full flex flex-col gap-6 relative py-4">
          {/* Fade edges vignettes */}
          <div className="absolute left-0 top-0 bottom-0 w-28 bg-gradient-to-r from-[#050505] to-transparent z-20 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-28 bg-gradient-to-l from-[#050505] to-transparent z-20 pointer-events-none" />

          {/* Row 1: Left */}
          <MarqueeRow items={row1} direction="left" speed={0.003} />

          {/* Row 2: Right */}
          <MarqueeRow items={row2} direction="right" speed={0.003} />
        </div>
      </div>
    </section>
  );
}
