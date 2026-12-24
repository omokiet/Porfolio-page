import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { backroomsAssetUrl } from './assets';
import { BACKROOMS_MUSIC_TRACKS } from './musicTracks';

export type PlaybackSourceMode = 'local' | 'youtube' | 'synth';

export interface BackroomsRadioHandle {
  seekTo: (seconds: number) => void;
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    opts: {
      width: string;
      height: string;
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
}

interface BackroomsRadioEngineProps {
  trackIndex: number;
  isPlaying: boolean;
  loopOne: boolean;
  musicVolume: number;
  musicMuted: boolean;
  dockRect: DOMRect | null;
  onSourceModeChange: (mode: PlaybackSourceMode) => void;
  onPlayingSync: (playing: boolean) => void;
  onTimeUpdate: (currentSec: number, durationSec: number) => void;
  onNextTrack: () => void;
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function ensureYouTubeApi(): Promise<YTGlobal> {
  const win = window as unknown as {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (win.YT && win.YT.Player) {
    return Promise.resolve(win.YT);
  }
  if (!ytApiPromise) {
    ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
      const prevCb = win.onYouTubeIframeAPIReady;
      win.onYouTubeIframeAPIReady = () => {
        prevCb?.();
        if (win.YT) resolve(win.YT);
        else reject(new Error('YT API missing'));
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('YT API blocked'));
      document.head.appendChild(script);
    });
  }
  return ytApiPromise;
}

const BackroomsRadioEngine = forwardRef<BackroomsRadioHandle, BackroomsRadioEngineProps>(
  function BackroomsRadioEngine(
    {
      trackIndex,
      isPlaying,
      loopOne,
      musicVolume,
      musicMuted,
      dockRect,
      onSourceModeChange,
      onPlayingSync,
      onTimeUpdate,
      onNextTrack,
    },
    ref
  ) {
    const track = BACKROOMS_MUSIC_TRACKS[trackIndex] ?? BACKROOMS_MUSIC_TRACKS[0];
    const localAudioRef = useRef<HTMLAudioElement | null>(null);
    const ytHostRef = useRef<HTMLDivElement | null>(null);
    const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
    const ytReadyRef = useRef(false);
    const modeRef = useRef<PlaybackSourceMode>('youtube');

    const effectiveVol = musicMuted ? 0 : Math.max(0, Math.min(1, musicVolume));
    const latestRef = useRef({
      track,
      isPlaying,
      loopOne,
      effectiveVol,
      onNextTrack,
      onSourceModeChange,
      onPlayingSync,
      onTimeUpdate,
    });
    useEffect(() => {
      latestRef.current = {
        track,
        isPlaying,
        loopOne,
        effectiveVol,
        onNextTrack,
        onSourceModeChange,
        onPlayingSync,
        onTimeUpdate,
      };
    });

    useImperativeHandle(
      ref,
      () => ({
        seekTo: (seconds: number) => {
          const safeSec = Math.max(0, seconds);
          if (modeRef.current === 'local' && localAudioRef.current) {
            localAudioRef.current.currentTime = safeSec;
          } else if (
            modeRef.current === 'youtube' &&
            ytPlayerRef.current &&
            ytReadyRef.current
          ) {
            ytPlayerRef.current.seekTo(safeSec, true);
          }
        },
      }),
      []
    );

    const applyYtVolume = (player: YTPlayerInstance, vol: number) => {
      const pct = Math.round(vol * 100);
      if (pct <= 0) {
        player.mute();
        player.setVolume(0);
      } else {
        player.unMute();
        player.setVolume(pct);
      }
    };

    // 1. Load track ONLY when track identity changes (never reload on pause/play!)
    useEffect(() => {
      let cancelled = false;
      const localUrl = backroomsAssetUrl(`music/${track.localFile}`);

      const startYouTubeOrSynth = () => {
        if (cancelled) return;
        const { isPlaying: wantPlay, effectiveVol: vol } = latestRef.current;

        if (!wantPlay && !ytPlayerRef.current) {
          modeRef.current = 'youtube';
          latestRef.current.onSourceModeChange('youtube');
          latestRef.current.onTimeUpdate(0, 0);
          return;
        }

        if (ytPlayerRef.current && ytReadyRef.current) {
          modeRef.current = 'youtube';
          latestRef.current.onSourceModeChange('youtube');
          if (wantPlay) {
            ytPlayerRef.current.loadVideoById(track.youtubeId);
          } else {
            ytPlayerRef.current.cueVideoById(track.youtubeId);
          }
          applyYtVolume(ytPlayerRef.current, vol);
          return;
        }

        void ensureYouTubeApi()
          .then((YT) => {
            if (cancelled || !ytHostRef.current) return;
            if (ytPlayerRef.current) {
              if (ytReadyRef.current) {
                if (latestRef.current.isPlaying) {
                  ytPlayerRef.current.loadVideoById(latestRef.current.track.youtubeId);
                } else {
                  ytPlayerRef.current.cueVideoById(latestRef.current.track.youtubeId);
                }
              }
              return;
            }

            const mountNode = document.createElement('div');
            ytHostRef.current.innerHTML = '';
            ytHostRef.current.appendChild(mountNode);

            ytPlayerRef.current = new YT.Player(mountNode, {
              width: '100%',
              height: '100%',
              videoId: latestRef.current.track.youtubeId,
              playerVars: {
                autoplay: latestRef.current.isPlaying ? 1 : 0,
                controls: 1,
                modestbranding: 1,
                rel: 0,
                playsinline: 1,
              },
              events: {
                onReady: () => {
                  if (cancelled || !ytPlayerRef.current) return;
                  ytReadyRef.current = true;
                  modeRef.current = 'youtube';
                  latestRef.current.onSourceModeChange('youtube');
                  applyYtVolume(ytPlayerRef.current, latestRef.current.effectiveVol);
                  if (latestRef.current.isPlaying) {
                    ytPlayerRef.current.playVideo();
                  } else {
                    ytPlayerRef.current.pauseVideo();
                  }
                },
                onStateChange: (ev) => {
                  if (ev.data === YT.PlayerState.PLAYING && ytPlayerRef.current) {
                    applyYtVolume(ytPlayerRef.current, latestRef.current.effectiveVol);
                    if (!latestRef.current.isPlaying) {
                      latestRef.current.onPlayingSync(true);
                    }
                  } else if (ev.data === YT.PlayerState.PAUSED) {
                    if (latestRef.current.isPlaying) {
                      latestRef.current.onPlayingSync(false);
                    }
                  } else if (ev.data === YT.PlayerState.ENDED) {
                    if (latestRef.current.loopOne && ytPlayerRef.current) {
                      ytPlayerRef.current.seekTo(0, true);
                      ytPlayerRef.current.playVideo();
                    } else {
                      latestRef.current.onNextTrack();
                    }
                  }
                },
                onError: () => {
                  modeRef.current = 'synth';
                  latestRef.current.onSourceModeChange('synth');
                },
              },
            });
          })
          .catch(() => {
            if (!cancelled) {
              modeRef.current = 'synth';
              latestRef.current.onSourceModeChange('synth');
            }
          });
      };

      void fetch(localUrl, { method: 'HEAD' })
        .then((res) => {
          if (cancelled) return;
          const ctype = res.headers.get('content-type') || '';
          const isRealAudio = res.ok && (ctype.startsWith('audio/') || ctype.includes('ogg'));
          if (isRealAudio && localAudioRef.current) {
            ytPlayerRef.current?.pauseVideo();
            modeRef.current = 'local';
            latestRef.current.onSourceModeChange('local');
            localAudioRef.current.src = localUrl;
            localAudioRef.current.volume = latestRef.current.effectiveVol;
            if (latestRef.current.isPlaying) {
              void localAudioRef.current.play().catch(() => {
                modeRef.current = 'synth';
                latestRef.current.onSourceModeChange('synth');
              });
            }
          } else {
            localAudioRef.current?.pause();
            startYouTubeOrSynth();
          }
        })
        .catch(() => {
          localAudioRef.current?.pause();
          startYouTubeOrSynth();
        });

      return () => {
        cancelled = true;
      };
    }, [track.id, track.localFile, track.youtubeId]);

    // 2. Sync play/pause & music volume cleanly without restarting the track
    useEffect(() => {
      if (localAudioRef.current && modeRef.current === 'local') {
        localAudioRef.current.volume = effectiveVol;
        localAudioRef.current.loop = loopOne;
        if (isPlaying) {
          void localAudioRef.current.play().catch(() => {});
        } else {
          localAudioRef.current.pause();
        }
        return;
      }

      if (modeRef.current === 'youtube') {
        if (ytPlayerRef.current && ytReadyRef.current) {
          applyYtVolume(ytPlayerRef.current, effectiveVol);
          const state = ytPlayerRef.current.getPlayerState?.();
          if (isPlaying && state !== 1) {
            ytPlayerRef.current.playVideo();
          } else if (!isPlaying && state === 1) {
            ytPlayerRef.current.pauseVideo();
          }
        } else if (isPlaying && !ytPlayerRef.current) {
          // Lazily initialize YT player if first Play happened after initial standby mount
          void ensureYouTubeApi()
            .then((YT) => {
              if (!ytHostRef.current || ytPlayerRef.current) return;
              const mountNode = document.createElement('div');
              ytHostRef.current.innerHTML = '';
              ytHostRef.current.appendChild(mountNode);
              ytPlayerRef.current = new YT.Player(mountNode, {
                width: '100%',
                height: '100%',
                videoId: latestRef.current.track.youtubeId,
                playerVars: {
                  autoplay: 1,
                  controls: 1,
                  modestbranding: 1,
                  rel: 0,
                  playsinline: 1,
                },
                events: {
                  onReady: () => {
                    if (!ytPlayerRef.current) return;
                    ytReadyRef.current = true;
                    modeRef.current = 'youtube';
                    latestRef.current.onSourceModeChange('youtube');
                    applyYtVolume(ytPlayerRef.current, latestRef.current.effectiveVol);
                    if (latestRef.current.isPlaying) {
                      ytPlayerRef.current.playVideo();
                    } else {
                      ytPlayerRef.current.pauseVideo();
                    }
                  },
                  onStateChange: (ev) => {
                    if (ev.data === YT.PlayerState.PLAYING && ytPlayerRef.current) {
                      applyYtVolume(ytPlayerRef.current, latestRef.current.effectiveVol);
                    } else if (ev.data === YT.PlayerState.ENDED) {
                      if (latestRef.current.loopOne && ytPlayerRef.current) {
                        ytPlayerRef.current.seekTo(0, true);
                        ytPlayerRef.current.playVideo();
                      } else {
                        latestRef.current.onNextTrack();
                      }
                    }
                  },
                  onError: () => {
                    modeRef.current = 'synth';
                    latestRef.current.onSourceModeChange('synth');
                  },
                },
              });
            })
            .catch(() => {
              modeRef.current = 'synth';
              latestRef.current.onSourceModeChange('synth');
            });
        }
      }
    }, [isPlaying, effectiveVol, loopOne]);

    // 3. Poll track elapsed & duration for live CRT seek bar
    useEffect(() => {
      const id = window.setInterval(() => {
        if (modeRef.current === 'local' && localAudioRef.current) {
          const cur = localAudioRef.current.currentTime || 0;
          const dur = Number.isFinite(localAudioRef.current.duration)
            ? localAudioRef.current.duration
            : 0;
          latestRef.current.onTimeUpdate(cur, dur);
        } else if (modeRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
          const cur = ytPlayerRef.current.getCurrentTime?.() || 0;
          const dur = ytPlayerRef.current.getDuration?.() || 0;
          latestRef.current.onTimeUpdate(cur, dur);
        }
      }, 500);
      return () => window.clearInterval(id);
    }, []);

    // 4. Local audio ended auto-next
    useEffect(() => {
      const audioEl = localAudioRef.current;
      if (!audioEl) return;
      const handleEnded = () => {
        if (!latestRef.current.loopOne) {
          latestRef.current.onNextTrack();
        }
      };
      audioEl.addEventListener('ended', handleEnded);
      return () => audioEl.removeEventListener('ended', handleEnded);
    }, []);

    // 5. Cleanup on unmount (returning to real portfolio)
    useEffect(() => {
      const audioEl = localAudioRef.current;
      return () => {
        audioEl?.pause();
        ytPlayerRef.current?.destroy();
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      };
    }, []);

    const isDockedVisible = dockRect !== null && dockRect.width > 10 && dockRect.height > 10;

    return (
      <>
        <audio ref={localAudioRef} preload="none" />
        <div
          ref={ytHostRef}
          className={
            isDockedVisible
              ? 'fixed overflow-hidden bg-black pointer-events-auto'
              : 'fixed overflow-hidden bg-black pointer-events-none'
          }
          style={
            isDockedVisible
              ? {
                  left: `${dockRect.left}px`,
                  top: `${dockRect.top}px`,
                  width: `${dockRect.width}px`,
                  height: `${dockRect.height}px`,
                  zIndex: 315,
                }
              : {
                  left: '-9999px',
                  top: '-9999px',
                  width: '1px',
                  height: '1px',
                  opacity: 0,
                }
          }
        />
      </>
    );
  }
);

export default BackroomsRadioEngine;
