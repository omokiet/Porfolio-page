import { useCallback, useEffect, useRef, useState } from 'react';
import NoSignal from '../components/NoSignal';
import { useLanguage } from '../context/LanguageContext';
import { MemoryScene } from './MemoryScene';
import { loadPhotos } from './photos';
import { loadPlace } from './place-data';
import type { Credit, ScreenId, UseId } from './place-data';
import { Sound } from './sound';
import { HOME_TITLE, backroomsText } from './text';
import TvPlayer from './TvPlayer';

interface BackroomsExperienceProps {
  onExit: () => void;
}

const VOLUME_KEY = 'backrooms_audio_volume';

function readVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    const n = raw === null ? 0.5 : Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.5;
  } catch {
    return 0.5;
  }
}

const button = 'border border-[#d8c37a]/45 px-3.5 py-2.5 min-h-11 text-left cursor-pointer hover:bg-[#d8c37a]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f1ead2]';

export default function BackroomsExperience({ onExit }: BackroomsExperienceProps) {
  const { lang } = useLanguage();
  const t = backroomsText(lang);
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MemoryScene | null>(null);
  const soundRef = useRef<Sound | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(true);
  const [begun, setBegun] = useState(false);
  const [aim, setAim] = useState<UseId | null>(null);
  const [tv, setTv] = useState<ScreenId | null>(null);
  const [screen, setScreen] = useState<DOMRect | null>(null);
  const [photos, setPhotos] = useState<readonly ImageBitmap[]>([]);
  const [tape, setTape] = useState(true);
  const [home, setHome] = useState(false);
  const [volume, setVolume] = useState(readVolume);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  const openMenu = useCallback(() => {
    sceneRef.current?.setPlaying(false);
    setMenu(true);
  }, []);

  const leaveTv = useCallback(() => {
    setTv(null);
    sceneRef.current?.leaveTv();
  }, []);
  const onTune = useCallback(() => soundRef.current?.tune(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const abort = new AbortController();
    let scene: MemoryScene | null = null;
    const sound = new Sound(readVolume());
    soundRef.current = sound;
    const stop = () => {
      abort.abort();
      scene?.dispose();
      sound.dispose();
      sceneRef.current = null;
      soundRef.current = null;
      if (import.meta.env.DEV) delete (window as { backrooms?: MemoryScene }).backrooms;
    };
    loadPlace(setProgress, abort.signal)
      .then((place) => {
        if (abort.signal.aborted) return;
        scene = new MemoryScene(canvas, place, {
          aim: setAim,
          use: (id) => {
            if (id === 'bed') {
              sound.fadeOut(calm ? 0.6 : 5.6);
              void scene?.lieDown().then(() => !abort.signal.aborted && onExit());
              return;
            }
            setTv(id);
            scene?.watch(id);
          },
          screen: setScreen,
          menu: openMenu,
          lost: () => {
            stop();
            setState('failed');
          },
          step: () => sound.step(),
          move: (depth, zone, around) => {
            sound.place(depth, zone, around);
            setHome(zone === 'home');
          },
          lampOut: (at) => sound.lampOut(at),
        }, calm);
        sceneRef.current = scene;
        if (import.meta.env.DEV) Object.assign(window, { backrooms: scene });
        setCredits(place.data.credits);
        setState('ready');
        // They may arrive late, or not at all; nobody waits for them
        loadPhotos(abort.signal)
          .then(({ all, tv }) => {
            if (abort.signal.aborted) return;
            setPhotos(tv);
            scene?.hang(all);
          })
          .catch(() => {});
      })
      .catch((error: unknown) => {
        if (abort.signal.aborted) return;
        console.warn('Backrooms:', error);
        setState('failed');
      });
    return stop;
  }, [calm, openMenu, onExit]);

  const enter = () => {
    setBegun(true);
    setMenu(false);
    soundRef.current?.start();
    sceneRef.current?.setPlaying(true);
    sceneRef.current?.lock();
  };
  const changeVolume = (v: number) => {
    setVolume(v);
    soundRef.current?.setVolume(v);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      // Private browsing: the choice simply lasts for this visit
    }
  };

  if (state === 'failed') return <NoSignal onExit={onExit} />;

  return (
    <div className="fixed inset-0 bg-black text-[#f1ead2] scheme-dark [--focus:#f1ead2] overflow-hidden grid place-items-center">
      <canvas ref={canvasRef} data-backrooms="" aria-label={t.canvas} className="col-start-1 row-start-1 block touch-none" />

      {/* the camcorder writes this into the picture, where a screen reader cannot see it */}
      <p role="status" lang="en" data-title="" className="sr-only">
        {home ? HOME_TITLE : ''}
      </p>

      {state === 'loading' && (
        <div data-state="loading" className="col-start-1 row-start-1 z-10 flex flex-col items-center gap-6 text-sm">
          <p role="status" className="tracking-widest">
            {t.loading}… {Math.round(progress * 100)}%
          </p>
          <button type="button" data-act="leave" onClick={onExit} className={button}>
            {t.leave}
          </button>
        </div>
      )}

      {state === 'ready' && !menu && aim && (
        <div className={`col-start-1 row-start-1 z-10 self-end pointer-events-none ${coarse ? 'mb-[max(20vh,6rem)]' : 'mb-[12vh]'}`}>
          {coarse ? (
            <button type="button" data-act="use" onClick={() => sceneRef.current?.use()} className={`${button} pointer-events-auto bg-black/70`}>
              {t.use[aim]}
            </button>
          ) : (
            <p data-hint="" className="bg-black/70 px-3 py-1.5 text-sm">
              <kbd className="border border-[#d8c37a]/60 px-1.5 mr-2">E</kbd>
              {t.use[aim]}
            </p>
          )}
        </div>
      )}

      {tv && screen && <TvPlayer key={tv} screenId={tv} rect={screen} text={t} photos={photos} onTune={onTune} onLeave={leaveTv} />}

      {state === 'ready' && !menu && !tv && coarse && (
        <button
          type="button"
          data-act="walk"
          onPointerDown={() => sceneRef.current?.setWalking(true)}
          onPointerUp={() => sceneRef.current?.setWalking(false)}
          onPointerCancel={() => sceneRef.current?.setWalking(false)}
          onPointerLeave={() => sceneRef.current?.setWalking(false)}
          onContextMenu={(e) => e.preventDefault()}
          className={`${button} fixed bottom-6 left-1/2 -translate-x-1/2 z-10 bg-black/70 select-none touch-none`}
        >
          {t.walk}
        </button>
      )}
      {state === 'ready' && !menu && !tv && coarse && (
        <button type="button" onClick={openMenu} aria-label="Menu" className={`${button} fixed top-4 right-4 z-10 bg-black/60`}>
          ☰
        </button>
      )}

      {state === 'ready' && menu && (
        <main className="col-start-1 row-start-1 z-20 w-[min(30rem,calc(100vw-32px))] max-h-[calc(100dvh-32px)] overflow-y-auto bg-[#0b0a06]/90 border-l-4 border-[#d8c37a] p-6 flex flex-col gap-4 text-sm leading-relaxed">
          <h1 className="text-3xl font-bold leading-tight text-balance">{t.title}</h1>
          <p>{t.intro}</p>
          <p className="text-[#cfc6a4]">{coarse ? t.touch : t.keys}</p>
          <button type="button" data-act="go" onClick={enter} className={`${button} bg-[#d8c37a] text-[#0b0a06] text-center font-bold hover:bg-[#e6d49a]`}>
            {begun ? t.resume : t.go}
          </button>
          <button type="button" data-act="leave" onClick={onExit} className={button}>
            {t.leave}
          </button>
          <label className="flex items-center gap-3">
            <span className="shrink-0">{t.volume}</span>
            <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => changeVolume(Number(e.target.value) / 100)} className="flex-1 accent-[#d8c37a]" />
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={tape}
              onChange={(e) => {
                setTape(e.target.checked);
                sceneRef.current?.setTape(e.target.checked);
              }}
              className="size-4 accent-[#d8c37a]"
            />
            <span>{t.tape}</span>
          </label>
          <details className="text-xs text-[#b9ae8a]">
            <summary className="cursor-pointer">{t.credits}</summary>
            <p className="mt-2">{t.inspired}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {credits.map((c) => (
                <li key={c.source}>
                  <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline">
                    {c.title}
                  </a>
                  {' · '}
                  {c.author.replace(/ \(.*/, '')}
                  {' · '}
                  {c.license.replace(/ \(.*/, '')}
                </li>
              ))}
            </ul>
          </details>
        </main>
      )}
    </div>
  );
}
