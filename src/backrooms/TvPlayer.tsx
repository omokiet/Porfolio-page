import { useEffect, useState } from 'react';
import type { backroomsText } from './text';
import type { Track } from './tracks';

interface TvPlayerProps {
  tracks: readonly Track[];
  /** Where the glass of the television is on the page. */
  rect: DOMRect;
  text: ReturnType<typeof backroomsText>;
  /** True while YouTube has the room to itself. */
  onAir: (on: boolean) => void;
  onLeave: () => void;
}

const key = 'whitespace-nowrap border border-[#d8c37a]/45 bg-black/75 px-2.5 min-h-11 text-xs sm:text-sm cursor-pointer hover:bg-[#d8c37a]/20 focus-visible:outline-2 focus-visible:outline-[#f1ead2]';

/** YouTube's own player, sitting on the screen of the television in plain sight. Nothing is ever drawn over it. */
export default function TvPlayer({ tracks, rect, text, onAir, onLeave }: TvPlayerProps) {
  const [at, setAt] = useState(0);
  const [signal, setSignal] = useState<'looking' | 'found' | 'none'>('looking');
  const track = tracks[at];
  const turn = (by: number) => setAt((i) => (i + by + tracks.length) % tracks.length);

  // Only once somebody is watching, and only if YouTube can be reached at all. Otherwise the snow stays.
  useEffect(() => {
    const abort = new AbortController();
    const give = window.setTimeout(() => abort.abort(), 6000);
    let here = true;
    fetch('https://www.youtube-nocookie.com/favicon.ico', { mode: 'no-cors', signal: abort.signal, credentials: 'omit' })
      .then(() => here && setSignal('found'))
      .catch(() => here && setSignal('none'))
      .finally(() => window.clearTimeout(give));
    return () => {
      here = false;
      window.clearTimeout(give);
      abort.abort();
    };
  }, []);

  useEffect(() => {
    if (signal !== 'found') return;
    onAir(true);
    return () => onAir(false);
  }, [signal, onAir]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return; // the key that turned the television on may still be held down
      if (['Escape', 'KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        onLeave();
      } else if (e.code === 'ArrowLeft') setAt((i) => (i - 1 + tracks.length) % tracks.length);
      else if (e.code === 'ArrowRight') setAt((i) => (i + 1) % tracks.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLeave, tracks.length]);

  return (
    <div data-tv={signal}>
      {signal === 'found' && (
        <iframe
          key={track.youtubeId}
          title={`${track.title} · ${track.artist}`}
          src={`https://www.youtube-nocookie.com/embed/${track.youtubeId}?autoplay=1&playsinline=1&rel=0`}
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          className="fixed z-20 bg-black"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        />
      )}
      <div className="fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4 text-sm">
        <p role="status" className="bg-black/75 px-3 py-1.5 text-center">
          {signal === 'none' ? text.noSignal : `${at + 1}/${tracks.length} · ${track.title} · ${track.artist}`}
        </p>
        <div className="flex gap-2">
          {signal !== 'none' && (
            <button type="button" data-act="prev" onClick={() => turn(-1)} className={key}>
              ← {text.previous}
            </button>
          )}
          <button type="button" data-act="leave-tv" onClick={onLeave} className={key}>
            {text.leaveTv}
          </button>
          {signal !== 'none' && (
            <button type="button" data-act="next" onClick={() => turn(1)} className={key}>
              {text.next} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
