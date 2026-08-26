import { useState, useEffect, useCallback } from 'react';

interface TextTypeProps {
  texts: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  showCursor?: boolean;
  cursorCharacter?: string;
  cursorBlinkDuration?: number;
  className?: string;
  cursorClassName?: string;
}

export default function TextType({
  texts,
  typingSpeed = 75,
  deletingSpeed = 50,
  pauseDuration = 1500,
  showCursor = true,
  cursorCharacter = '_',
  cursorBlinkDuration = 0.5,
  className = '',
  cursorClassName = '',
}: TextTypeProps) {
  const [displayed, setDisplayed] = useState('');
  const [textIndex, setTextIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const currentText = texts[textIndex] || '';

  const tick = useCallback(() => {
    if (isDeleting) {
      setDisplayed(prev => prev.slice(0, -1));
    } else {
      setDisplayed(prev => currentText.slice(0, prev.length + 1));
    }
  }, [isDeleting, currentText]);

  useEffect(() => {
    if (!texts.length) return;

    let delay: number;

    if (!isDeleting && displayed === currentText) {
      delay = pauseDuration;
      const timeout = setTimeout(() => setIsDeleting(true), delay);
      return () => clearTimeout(timeout);
    }

    if (isDeleting && displayed === '') {
      setIsDeleting(false);
      setTextIndex(prev => (prev + 1) % texts.length);
      return;
    }

    delay = isDeleting ? deletingSpeed : typingSpeed;
    const timeout = setTimeout(tick, delay);
    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, currentText, texts, typingSpeed, deletingSpeed, pauseDuration, tick]);

  if (!texts.length) return null;

  return (
    <span className={`inline-flex items-center ${className}`}>
      <span>{displayed}</span>
      {showCursor && (
        <span
          className={`ml-[1px] ${cursorClassName}`}
          style={{
            animation: `blink ${cursorBlinkDuration}s step-end infinite`,
          }}
        >
          {cursorCharacter}
        </span>
      )}
      <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>
    </span>
  );
}
