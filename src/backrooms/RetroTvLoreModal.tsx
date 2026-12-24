import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Pause,
  Play,
  Radio,
  Repeat,
  SkipBack,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import type { PlaybackSourceMode } from './BackroomsRadioEngine';
import { BACKROOMS_MUSIC_TRACKS } from './musicTracks';

interface RetroTvLoreModalProps {
  activeTab: 'tv' | 'lore';
  trackIndex: number;
  isPlaying: boolean;
  loopOne: boolean;
  musicVolume: number;
  musicMuted: boolean;
  currentTimeSec: number;
  durationSec: number;
  sourceMode: PlaybackSourceMode;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onToggleMusicMute: () => void;
  onSeek: (sec: number) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSwitchTab: (tab: 'tv' | 'lore') => void;
  onDockRectChange: (rect: DOMRect | null) => void;
  onClose: (relockPointer: boolean) => void;
}

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function RetroTvLoreModal({
  activeTab,
  trackIndex,
  isPlaying,
  loopOne,
  musicVolume,
  musicMuted,
  currentTimeSec,
  durationSec,
  sourceMode,
  onSelectTrack,
  onTogglePlay,
  onToggleLoop,
  onChangeMusicVolume,
  onToggleMusicMute,
  onSeek,
  onPrevTrack,
  onNextTrack,
  onSwitchTab,
  onDockRectChange,
  onClose,
}: RetroTvLoreModalProps) {
  const { lang } = useLanguage();
  const { BACKROOMS } = getTranslations(lang);
  const [loreSubTab, setLoreSubTab] = useState<'personal' | 'history' | 'kv31'>('personal');
  const screenSlotRef = useRef<HTMLDivElement | null>(null);

  const track = BACKROOMS_MUSIC_TRACKS[trackIndex] ?? BACKROOMS_MUSIC_TRACKS[0];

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

  useLayoutEffect(() => {
    const updateRect = () => {
      if (activeTab === 'tv' && screenSlotRef.current) {
        onDockRectChange(screenSlotRef.current.getBoundingClientRect());
      } else {
        onDockRectChange(null);
      }
    };
    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
      onDockRectChange(null);
    };
  }, [activeTab, onDockRectChange]);

  const maxDur = durationSec > 0 ? durationSec : 1;
  const clampedCur = Math.min(currentTimeSec, maxDur);

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 tech-font"
      onClick={() => onClose(true)}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-[#12120E] border-2 border-[#D4B450] text-[#EAEAEA] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-20 bg-[#1B1A12] border-b border-[#D4B450]/40 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D4B450]">
            {activeTab === 'tv' ? <Tv size={14} /> : <BookOpen size={14} />}
            <span>
              {activeTab === 'tv' ? BACKROOMS.retroTvTitle : BACKROOMS.loreWallTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="px-2.5 py-1 text-[11px] border border-[#2A2A2A] text-[#EAEAEA] hover:border-[#D4B450] hover:text-[#D4B450] flex items-center gap-1 cursor-pointer"
          >
            <span>{BACKROOMS.closeModal}</span>
            <X size={13} />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5 text-sm">
          {/* Primary 2-Tab Switch */}
          <div className="flex flex-wrap gap-2 border-b border-[#2F2D1E] pb-3">
            <button
              type="button"
              onClick={() => onSwitchTab('tv')}
              className={`px-3 py-1.5 text-xs border flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'tv'
                  ? 'border-[#4AF626] bg-[#10200d] text-[#4AF626]'
                  : 'border-[#2F2D1E] text-[#8E8E8E]'
              }`}
            >
              <Radio size={13} />
              <span>{BACKROOMS.tabTvJukebox}</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('lore')}
              className={`px-3 py-1.5 text-xs border flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'lore'
                  ? 'border-[#FFB000] bg-[#241b0a] text-[#FFB000]'
                  : 'border-[#2F2D1E] text-[#8E8E8E]'
              }`}
            >
              <BookOpen size={13} />
              <span>{BACKROOMS.tabLoreArchive}</span>
            </button>
          </div>

          {activeTab === 'tv' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: 1990s CRT TV Housing */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="relative border-4 border-[#3a3628] bg-[#1e1c16] p-3 shadow-inner">
                  <div className="relative aspect-video w-full bg-[#070d0a] border-2 border-[#0e120f] overflow-hidden">
                    <div ref={screenSlotRef} className="w-full h-full" />

                    {(sourceMode !== 'youtube' || !isPlaying) && (
                      <div className="absolute inset-0 z-[316] bg-[#07100c]/92 flex flex-col items-center justify-center p-4 text-center gap-2 pointer-events-none">
                        <span className="text-[11px] text-[#4AF626] tracking-widest">
                          {track.channel} · {isPlaying ? sourceMode.toUpperCase() : 'STANDBY'}
                        </span>
                        <h3 className="text-lg sm:text-xl font-bold text-[#EAEAEA]">
                          {track.title}
                        </h3>
                        <span className="text-xs text-[#D4B450]">
                          {track.artist} · {track.album}
                        </span>
                      </div>
                    )}

                    <div
                      className="absolute inset-0 pointer-events-none z-[318] opacity-20"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.45) 2px, rgba(0,0,0,0.45) 4px)',
                      }}
                    />
                    <div className="absolute top-2.5 left-3 z-[319] pointer-events-none px-2 py-0.5 bg-black/70 text-[#4AF626] text-[10px] tracking-widest">
                      {track.channel} {isPlaying ? '▶ LIVE' : '⏸ PAUSED'}
                    </div>
                  </div>

                  {/* Seek / Progress Scrub Bar */}
                  <div className="mt-3 flex items-center gap-2.5 text-[10px] text-[#A8A8A8]">
                    <span className="w-10 tabular-nums">{formatClock(currentTimeSec)}</span>
                    <input
                      type="range"
                      min={0}
                      max={Math.floor(maxDur)}
                      step={1}
                      value={Math.floor(clampedCur)}
                      disabled={durationSec <= 0 || sourceMode === 'synth'}
                      onChange={(e) => onSeek(Number(e.target.value))}
                      aria-label="Seek track"
                      className="flex-1 accent-[#4AF626] cursor-pointer h-1.5 disabled:opacity-40"
                    />
                    <span className="w-10 text-right tabular-nums">{formatClock(durationSec)}</span>
                  </div>

                  {/* Tactile CRT Control Deck + Independent Music Volume */}
                  <div className="mt-2.5 flex items-center justify-between gap-3 flex-wrap border-t border-[#2F2D1E] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onPrevTrack}
                        className="px-2.5 py-1.5 text-xs bg-[#141410] border border-[#2F2D1E] hover:border-[#D4B450] cursor-pointer"
                        aria-label="Previous channel"
                      >
                        <SkipBack size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={onTogglePlay}
                        className="px-3.5 py-1.5 text-xs bg-[#10200d] border border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] flex items-center gap-1.5 font-bold cursor-pointer"
                      >
                        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                        <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onNextTrack}
                        className="px-2.5 py-1.5 text-xs bg-[#141410] border border-[#2F2D1E] hover:border-[#D4B450] cursor-pointer"
                        aria-label="Next channel"
                      >
                        <SkipForward size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={onToggleLoop}
                        className={`px-2 py-1.5 text-[10px] border flex items-center gap-1 cursor-pointer ${
                          loopOne
                            ? 'border-[#FFB000] bg-[#241b0a] text-[#FFB000]'
                            : 'border-[#2F2D1E] bg-[#141410] text-[#8E8E8E]'
                        }`}
                        title={loopOne ? 'Loop current track' : 'Auto advance next'}
                      >
                        <Repeat size={12} />
                        <span>{loopOne ? 'LOOP' : 'AUTO'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1.5 bg-[#141410] border border-[#2F2D1E] px-2 py-1">
                        <button
                          type="button"
                          onClick={onToggleMusicMute}
                          aria-label="Mute music"
                          className="cursor-pointer flex items-center"
                        >
                          {musicMuted || musicVolume <= 0.001 ? (
                            <VolumeX size={13} className="text-[#FF2A2A]" />
                          ) : (
                            <Volume2 size={13} className="text-[#4AF626]" />
                          )}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={musicMuted ? 0 : Math.round(musicVolume * 100)}
                          onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                          aria-label="Music volume"
                          className="w-20 accent-[#D4B450] cursor-pointer h-1"
                        />
                        <span className="text-[10px] text-[#D4B450] w-7 text-right tabular-nums">
                          {musicMuted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                        </span>
                      </div>

                      <a
                        href={`https://www.youtube.com/watch?v=${track.youtubeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#8E8E8E] hover:text-[#D4B450] inline-flex items-center gap-1"
                      >
                        <ExternalLink size={12} />
                        <span>YT</span>
                      </a>
                    </div>
                  </div>
                </div>

                <div className="border border-[#2F2D1E] bg-[#181710] p-3 text-xs text-[#CFCFCF] leading-relaxed">
                  <span className="text-[#D4B450] font-bold block mb-1">
                    {track.title} — {track.artist} ({track.album})
                  </span>
                  <span>{lang === 'vi' ? track.noteVi : track.noteEn}</span>
                </div>
              </div>

              {/* Right: 8-Channel Selector */}
              <div className="lg:col-span-5 flex flex-col gap-2">
                <span className="text-[11px] uppercase tracking-widest text-[#8E8E8E]">
                  {BACKROOMS.tvChannelsLabel}
                </span>
                <div className="flex flex-col gap-1.5 max-h-[370px] overflow-y-auto pr-1">
                  {BACKROOMS_MUSIC_TRACKS.map((item, idx) => {
                    const active = idx === trackIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTrack(idx)}
                        className={`text-left px-3 py-2.5 border transition-colors cursor-pointer flex flex-col gap-0.5 ${
                          active
                            ? 'border-[#4AF626] bg-[#10200d] text-[#EAEAEA]'
                            : 'border-[#2F2D1E] bg-[#181710] text-[#A8A8A8] hover:border-[#D4B450]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={active ? 'text-[#4AF626] font-bold' : 'text-[#D4B450]'}>
                            {item.channel} · {item.artist}
                          </span>
                          <span className="text-[10px] text-[#8E8E8E]">{item.year}</span>
                        </div>
                        <span className="text-xs font-medium truncate">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[#8E8E8E] leading-relaxed pt-1">
                  {BACKROOMS.tvPersistHint}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['personal', BACKROOMS.loreTabPersonal],
                    ['history', BACKROOMS.loreTabHistory],
                    ['kv31', BACKROOMS.loreTabKv31],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLoreSubTab(key)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      loreSubTab === key
                        ? 'border-[#FFB000] bg-[#241b0a] text-[#FFB000]'
                        : 'border-[#2F2D1E] text-[#8E8E8E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {loreSubTab === 'personal' && (
                <div className="border border-[#D4B450]/50 bg-[#181710] p-5 flex flex-col gap-3">
                  <span className="text-xs text-[#D4B450] uppercase tracking-widest">
                    {BACKROOMS.lorePersonalHeading}
                  </span>
                  <p className="text-[#E0E0E0] leading-relaxed text-sm whitespace-pre-line">
                    {BACKROOMS.lorePersonalBody}
                  </p>
                </div>
              )}

              {loreSubTab === 'history' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BACKROOMS.loreHistoryItems.map((item) => (
                    <div
                      key={item.year}
                      className="border border-[#2F2D1E] bg-[#181710] p-4 flex flex-col gap-1.5"
                    >
                      <span className="text-xs font-bold text-[#FFB000]">{item.year}</span>
                      <h4 className="text-sm font-bold text-[#EAEAEA]">{item.title}</h4>
                      <p className="text-xs text-[#C2C2C2] leading-relaxed">{item.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {loreSubTab === 'kv31' && (
                <div className="flex flex-col gap-2.5">
                  {BACKROOMS.loreKv31Timeline.map((entry) => (
                    <div
                      key={entry.date}
                      className="border-l-2 border-[#4AF626] bg-[#181710] px-4 py-3 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#4AF626] font-bold">{entry.date}</span>
                        <span className="text-[#D4B450] text-[11px]">{entry.episode}</span>
                      </div>
                      <p className="text-xs text-[#CFCFCF] leading-relaxed">{entry.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
