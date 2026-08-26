interface TerminalBadgeProps {
  text: string;
  className?: string;
}

export default function TerminalBadge({ text, className = '' }: TerminalBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md border border-sky-500/30 bg-[#070b14]/90 backdrop-blur-md font-mono text-[11px] tracking-wider text-sky-400 uppercase shadow-[0_0_15px_rgba(14,165,233,0.12)] hover:border-sky-400/60 hover:shadow-[0_0_20px_rgba(14,165,233,0.25)] transition-all duration-300 group ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse group-hover:scale-125 transition-transform duration-300" />
      <span className="text-slate-600 font-bold select-none">[</span>
      <span className="text-sky-300 font-medium tracking-widest">{text}</span>
      <span className="text-slate-600 font-bold select-none">]</span>
    </div>
  );
}
