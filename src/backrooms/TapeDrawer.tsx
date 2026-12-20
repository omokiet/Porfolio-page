import { useEffect } from 'react';
import { Film, Lock, X } from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';

interface TapeDrawerProps {
  collectedTapes: readonly string[];
  onClose: (relockPointer: boolean) => void;
}

const ALL_TAPES = ['tape-01', 'tape-02', 'tape-03', 'tape-04'] as const;

export default function TapeDrawer({ collectedTapes, onClose }: TapeDrawerProps) {
  const { lang } = useLanguage();
  const { BACKROOMS } = getTranslations(lang);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 tech-font"
      onClick={() => onClose(true)}
    >
      <div
        className="w-full max-w-xl bg-[#12120E] border-2 border-[#D4B450] text-[#EAEAEA] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#1B1A12] border-b border-[#D4B450]/40 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4B450]">
            <Film size={14} />
            <span>
              {BACKROOMS.tapesBtn} ({collectedTapes.length}/{ALL_TAPES.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="px-2.5 py-1 text-[11px] border border-[#2A2A2A] hover:border-[#D4B450] flex items-center gap-1 cursor-pointer"
          >
            <span>{BACKROOMS.closeModal}</span>
            <X size={13} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3 max-h-[75vh] overflow-y-auto">
          {ALL_TAPES.map((id) => {
            const unlocked = collectedTapes.includes(id);
            const entry = BACKROOMS.tapeLogs[id];
            return (
              <div
                key={id}
                className={`border p-3.5 flex flex-col gap-1.5 ${
                  unlocked
                    ? 'border-[#D4B450]/60 bg-[#181710]'
                    : 'border-[#2A2A2A] bg-[#0D0D0B] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={unlocked ? 'text-[#D4B450] font-bold' : 'text-[#8E8E8E]'}>
                    {entry.title}
                  </span>
                  {!unlocked && <Lock size={13} className="text-[#8E8E8E]" />}
                </div>
                <p className="text-xs text-[#C8C8C8] leading-relaxed">
                  {unlocked
                    ? entry.body
                    : lang === 'vi'
                    ? 'Chưa tìm thấy — hãy tìm cuộn băng phát sáng trong các tầng.'
                    : 'Not collected yet — search glowing cassettes across the levels.'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
