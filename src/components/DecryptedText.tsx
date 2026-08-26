import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  sequential?: boolean;
  revealDirection?: 'start' | 'end' | 'center';
  useOriginalCharsOnly?: boolean;
  characters?: string;
  className?: string;
  parentClassName?: string;
  encryptedClassName?: string;
  animateOn?: 'view' | 'hover';
  onAnimationComplete?: () => void;
}

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+{}|:<>?';

export default function DecryptedText({
  text,
  speed = 50,
  maxIterations = 10,
  sequential = false,
  revealDirection = 'start',
  useOriginalCharsOnly = false,
  characters = DEFAULT_CHARS,
  className = '',
  parentClassName = '',
  encryptedClassName = 'opacity-50',
  animateOn = 'view',
  onAnimationComplete,
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const [isHovering, setIsHovering] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const iterationRef = useRef(0);
  const containerRef = useRef<HTMLSpanElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.5 });

  const getRandomChar = useCallback(
    (originalChar: string) => {
      if (originalChar === ' ') return ' ';
      if (useOriginalCharsOnly) {
        const chars = text.replace(/\s/g, '');
        return chars[Math.floor(Math.random() * chars.length)];
      }
      return characters[Math.floor(Math.random() * characters.length)];
    },
    [text, characters, useOriginalCharsOnly]
  );

  const getRevealOrder = useCallback(
    (length: number) => {
      const indices = Array.from({ length }, (_, i) => i);
      switch (revealDirection) {
        case 'end':
          return indices.reverse();
        case 'center': {
          const result: number[] = [];
          let left = Math.floor(length / 2);
          let right = left + 1;
          while (left >= 0 || right < length) {
            if (left >= 0) result.push(left--);
            if (right < length) result.push(right++);
          }
          return result;
        }
        default:
          return indices;
      }
    },
    [revealDirection]
  );

  useEffect(() => {
    setDisplayText(text);
    setHasAnimated(false);
  }, [text]);

  useEffect(() => {
    if (animateOn === 'view' && !isInView) return;
    if (animateOn === 'hover' && !isHovering) return;
    if (hasAnimated && animateOn === 'view') return;

    iterationRef.current = 0;
    const revealOrder = getRevealOrder(text.length);
    const revealed = new Set<number>();

    const interval = setInterval(() => {
      iterationRef.current += 1;

      if (sequential) {
        const charsToReveal = Math.floor(
          (iterationRef.current / maxIterations) * text.length
        );
        for (let i = 0; i < charsToReveal && i < revealOrder.length; i++) {
          revealed.add(revealOrder[i]);
        }
      }

      setDisplayText(
        text
          .split('')
          .map((char, i) => {
            if (char === ' ') return ' ';
            if (sequential && revealed.has(i)) return char;
            if (!sequential && iterationRef.current >= maxIterations) return char;
            return getRandomChar(char);
          })
          .join('')
      );

      if (iterationRef.current >= maxIterations) {
        clearInterval(interval);
        setDisplayText(text);
        setHasAnimated(true);
        onAnimationComplete?.();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [
    text,
    speed,
    maxIterations,
    sequential,
    isHovering,
    isInView,
    animateOn,
    hasAnimated,
    getRandomChar,
    getRevealOrder,
    onAnimationComplete,
  ]);

  const handleMouseEnter = () => {
    if (animateOn === 'hover') {
      setIsHovering(true);
      setHasAnimated(false);
    }
  };

  const handleMouseLeave = () => {
    if (animateOn === 'hover') {
      setIsHovering(false);
      setDisplayText(text);
    }
  };

  return (
    <motion.span
      ref={containerRef}
      className={parentClassName}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      aria-label={text}
    >
      {displayText.split('').map((char, i) => {
        const isRevealed = char === text[i];
        return (
          <span
            key={`${i}-${char}`}
            className={isRevealed ? className : encryptedClassName}
          >
            {char}
          </span>
        );
      })}
    </motion.span>
  );
}
