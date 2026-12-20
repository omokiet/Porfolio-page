import { useState } from 'react';
import { CheckCircle2, RotateCcw, Zap } from 'lucide-react';

interface BreakerPuzzleProps {
  title: string;
  description: string;
  solvedText: string;
  alreadySolved: boolean;
  onSolved: () => void;
}

const INITIAL_SWITCHES: [boolean, boolean, boolean] = [false, false, false];

export default function BreakerPuzzle({
  title,
  description,
  solvedText,
  alreadySolved,
  onSolved,
}: BreakerPuzzleProps) {
  const [switches, setSwitches] = useState<[boolean, boolean, boolean]>(() =>
    alreadySolved ? [true, true, true] : [...INITIAL_SWITCHES]
  );

  const isSolved = switches[0] && switches[1] && switches[2];

  const toggleSwitch = (index: 0 | 1 | 2) => {
    if (isSolved) return;
    const next: [boolean, boolean, boolean] = [...switches];
    // Coupled circuit breaker matrix (invertible over GF(2), always solvable)
    if (index === 0) {
      next[0] = !next[0];
      next[1] = !next[1];
    } else if (index === 1) {
      next[1] = !next[1];
    } else {
      next[1] = !next[1];
      next[2] = !next[2];
    }
    setSwitches(next);
    if (next[0] && next[1] && next[2]) {
      onSolved();
    }
  };

  const reset = () => {
    if (isSolved) return;
    setSwitches([...INITIAL_SWITCHES]);
  };

  return (
    <div className="border border-[#2F2D1E] bg-[#14130D] p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#FFB000]">
          <Zap size={14} />
          <span>{title}</span>
        </div>
        {!isSolved && (
          <button
            type="button"
            onClick={reset}
            className="text-[11px] px-2 py-1 border border-[#2F2D1E] text-[#8E8E8E] hover:text-[#EAEAEA] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={11} />
            <span>RESET</span>
          </button>
        )}
      </div>

      <p className="text-xs text-[#C2C2C2] leading-relaxed">{description}</p>

      <div className="grid grid-cols-3 gap-3">
        {(['BUS-A', 'BUS-B', 'BUS-C'] as const).map((label, idx) => {
          const active = switches[idx];
          return (
            <button
              key={label}
              type="button"
              disabled={isSolved}
              onClick={() => toggleSwitch(idx as 0 | 1 | 2)}
              className={`p-4 border-2 flex flex-col items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#4AF626] bg-[#132210] text-[#4AF626]'
                  : 'border-[#2F2D1E] bg-[#0B0C08] text-[#8E8E8E] hover:border-[#FFB000]'
              }`}
            >
              <span className="text-xs font-bold tracking-widest">{label}</span>
              <span className="text-sm font-bold">{active ? 'ONLINE' : 'TRIPPED'}</span>
              <span className="text-[10px] opacity-75">
                {idx === 0 ? 'LINK: A+B' : idx === 1 ? 'LINK: B' : 'LINK: B+C'}
              </span>
            </button>
          );
        })}
      </div>

      {isSolved && (
        <div className="border border-[#4AF626] bg-[#101f0d] p-3 flex items-center gap-2 text-xs text-[#4AF626]">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{solvedText}</span>
        </div>
      )}
    </div>
  );
}
