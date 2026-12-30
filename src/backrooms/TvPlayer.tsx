import { useEffect, useRef, useState } from 'react';
import type { ScreenId } from './place-data';
import type { backroomsText } from './text';

interface TvPlayerProps {
  screenId: ScreenId;
  rect: DOMRect;
  text: ReturnType<typeof backroomsText>;
  photos: readonly ImageBitmap[];
  onTune: () => void;
  onLeave: () => void;
}

const SMPTE = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
const key = 'whitespace-nowrap border border-[#d8c37a]/45 bg-black/75 px-2.5 min-h-11 text-xs sm:text-sm cursor-pointer hover:bg-[#d8c37a]/20 focus-visible:outline-2 focus-visible:outline-[#f1ead2]';

export default function TvPlayer({ screenId, rect, text, photos, onTune, onLeave }: TvPlayerProps) {
  const channels = text.channels[screenId];
  const [at, setAt] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const channel = channels[at];
  const photo = channel.kind === 'photos' && channel.photo !== undefined ? photos[channel.photo] : undefined;
  const turn = (by: number) => {
    setAt((i) => (i + by + channels.length) % channels.length);
    onTune();
  };

  useEffect(() => {
    if (!photo) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min((w * 0.92) / photo.width, (h * 0.84) / photo.height);
    const dw = photo.width * scale;
    const dh = photo.height * scale;
    ctx.drawImage(photo, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }, [photo, rect.width, rect.height]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['Escape', 'KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        onLeave();
      } else if (e.code === 'ArrowLeft') {
        setAt((i) => (i - 1 + channels.length) % channels.length);
        onTune();
      } else if (e.code === 'ArrowRight') {
        setAt((i) => (i + 1) % channels.length);
        onTune();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLeave, onTune, channels.length]);

  return (
    <div data-tv={channel.kind}>
      <div
        data-tv-screen=""
        className="fixed z-20 overflow-hidden select-none font-mono"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
      >
        {(channel.kind === 'snow' || channel.kind === 'standby') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <p className="text-sm font-bold tracking-[0.2em] sm:text-lg">{channel.lines[0]}</p>
            <p className="text-xs tracking-[0.18em] text-white/80 sm:text-sm">{channel.lines[1]}</p>
          </div>
        )}

        {channel.kind === 'bars' && (
          <div className="flex h-full w-full flex-col bg-black">
            <div className="grid h-[78%] w-full grid-cols-7">
              {SMPTE.map((color) => (
                <div key={color} style={{ background: color }} />
              ))}
            </div>
            <div className="flex flex-1 items-center justify-between gap-2 bg-[#0a0d12] px-3 text-[11px] tracking-widest text-[#e5e7eb] sm:px-5 sm:text-xs">
              <span>{channel.lines[0]}</span>
              <span>{channel.lines[1]}</span>
            </div>
          </div>
        )}

        {channel.kind === 'note' && (
          <div className="flex h-full w-full flex-col justify-between bg-[#071126]/92 p-4 text-[#d8f3dc] sm:p-6">
            <div className="flex items-center justify-between border-b border-[#7dff8a]/40 pb-2 text-xs tracking-[0.16em] text-[#7dff8a]">
              <span>{channel.title}</span>
              <span>{channel.code}</span>
            </div>
            <div className="my-auto flex flex-col gap-2 text-center text-sm leading-relaxed sm:text-base">
              {channel.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="text-right text-[11px] tracking-widest text-[#7dff8a]/70">TXT</p>
          </div>
        )}

        {channel.kind === 'photos' && (
          <div className="relative h-full w-full bg-[#05080f]">
            {photo ? (
              <>
                <canvas ref={canvasRef} className="block h-full w-full" />
                <span className="absolute bottom-2 left-3 bg-black/70 px-1.5 py-0.5 text-[11px] tracking-widest text-[#7dff8a]">
                  {channel.lines[0]}
                </span>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-xs tracking-[0.18em] text-[#7dff8a] sm:text-sm">
                {channel.lines[1]}
              </div>
            )}
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0 1px, transparent 1px 3px)' }}
        />
        {channel.kind !== 'note' && (
          <span className="pointer-events-none absolute top-2.5 right-3 bg-black/45 px-1.5 py-0.5 text-xs font-bold tracking-widest text-[#7dff8a]">
            {channel.code}
          </span>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4 text-sm">
        <p role="status" className="bg-black/75 px-3 py-1.5 text-center">
          {at + 1}/{channels.length} · {channel.code} · {channel.title}
        </p>
        <div className="flex gap-2">
          <button type="button" data-act="prev" onClick={() => turn(-1)} className={key}>
            ← {text.previous}
          </button>
          <button type="button" data-act="leave-tv" onClick={onLeave} className={key}>
            {text.leaveTv}
          </button>
          <button type="button" data-act="next" onClick={() => turn(1)} className={key}>
            {text.next} →
          </button>
        </div>
      </div>
    </div>
  );
}
