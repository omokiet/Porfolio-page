interface TerminalBadgeProps {
  text: string;
  className?: string;
}

export default function TerminalBadge({ text, className = '' }: TerminalBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 px-3 py-1.5 border border-[#2A2A2A] bg-[#1E1E1E] tech-font text-[11px] tracking-[0.12em] text-[#8E8E8E] uppercase ${className}`}
    >
      <span className="ctfd-status online" />
      <span className="ctfd-eyebrow !m-0">{text}</span>
    </div>
  );
}
