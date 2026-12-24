import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Film,
  Flashlight,
  LogOut,
  Map as MapIcon,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import {
  LANDMARK_POSITIONS,
  LEVEL2_LANDMARKS,
  LEVEL37_LANDMARKS,
  LEVELS,
  PROJECT_ANCHORS,
} from './levels';
import { BACKROOMS_MUSIC_TRACKS, ENABLE_RETRO_RADIO } from './musicTracks';
import type { CamcorderMode, InteractTarget, LevelId, MobileInputState, PlayerPose } from './types';

interface BackroomsHUDProps {
  currentLevel: LevelId;
  pointerLocked: boolean;
  isTouchDevice: boolean;
  hasModalOpen: boolean;
  muted: boolean;
  volume: number;
  flashlightOn: boolean;
  camcorderMode: CamcorderMode;
  showMinimap: boolean;
  deadEndActive: boolean;
  playerPose: PlayerPose;
  discoveredCount: number;
  totalTargets: number;
  collectedTapes: readonly string[];
  toastMsg: string | null;
  hoverTarget: InteractTarget | null;
  musicTrackIndex: number;
  musicPlaying: boolean;
  musicVolume: number;
  musicMuted: boolean;
  onToggleRadioPlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onOpenRetroTv: () => void;
  onSelectLevel: (level: LevelId) => void;
  onOpenTapes: () => void;
  onToggleMute: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleFlashlight: () => void;
  onToggleCamcorderMode: () => void;
  onToggleMinimap: () => void;
  onExit: () => void;
  onInteract: () => void;
  onResumeLock: () => void;
  onMobileInputChange: (next: MobileInputState) => void;
}

export default function BackroomsHUD({
  currentLevel,
  pointerLocked,
  isTouchDevice,
  hasModalOpen,
  muted,
  volume,
  flashlightOn,
  camcorderMode,
  showMinimap,
  deadEndActive,
  playerPose,
  discoveredCount,
  totalTargets,
  collectedTapes,
  toastMsg,
  hoverTarget,
  musicTrackIndex,
  musicPlaying,
  musicVolume,
  musicMuted,
  onToggleRadioPlay,
  onPrevTrack,
  onNextTrack,
  onChangeMusicVolume,
  onOpenRetroTv,
  onSelectLevel,
  onOpenTapes,
  onToggleMute,
  onChangeVolume,
  onToggleFlashlight,
  onToggleCamcorderMode,
  onToggleMinimap,
  onExit,
  onInteract,
  onResumeLock,
  onMobileInputChange,
}: BackroomsHUDProps) {
  const { lang, setLang } = useLanguage();
  const { BACKROOMS, PROJECTS_DATA } = getTranslations(lang);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [touchState, setTouchState] = useState<MobileInputState>({
    moveX: 0,
    moveY: 0,
    sprint: false,
  });

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const updateTouch = (patch: Partial<MobileInputState>) => {
    setTouchState((prev) => {
      const next = { ...prev, ...patch };
      onMobileInputChange(next);
      return next;
    });
  };

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  let hoverLabel = '';
  if (hoverTarget) {
    if (hoverTarget.kind === 'project') {
      const found = PROJECTS_DATA.find((p) => p.id === hoverTarget.projectId);
      hoverLabel = found ? found.title : 'PROJECT';
    } else if (hoverTarget.kind === 'portal') {
      hoverLabel = `${BACKROOMS.portalPrefix} ${BACKROOMS.levels[hoverTarget.targetLevel]}`;
    } else if (hoverTarget.kind === 'tape') {
      hoverLabel = `${BACKROOMS.tapePickupPrefix} ${hoverTarget.tapeId.toUpperCase()}`;
    } else if (hoverTarget.kind === 'sreConsole') {
      hoverLabel = BACKROOMS.sreZoneTitle;
    } else if (hoverTarget.kind === 'poolPedestal') {
      hoverLabel = BACKROOMS.poolZoneTitle;
    } else if (hoverTarget.kind === 'arcade') {
      hoverLabel = BACKROOMS.arcadeZones[hoverTarget.game];
    } else if (hoverTarget.kind === 'breaker') {
      hoverLabel = BACKROOMS.breakerZoneTitle;
    } else if (hoverTarget.kind === 'retroTv') {
      hoverLabel = BACKROOMS.retroTvTitle;
    } else if (hoverTarget.kind === 'loreWall') {
      hoverLabel = BACKROOMS.loreWallTitle;
    } else {
      hoverLabel = BACKROOMS.zones[hoverTarget.kind];
    }
  }

  const levelDef = LEVELS[currentLevel];
  const worldW = levelDef.cols * levelDef.tileSize;
  const worldD = levelDef.rows * levelDef.tileSize;
  const playerPctX = (playerPose.x / worldW) * 100;
  const playerPctZ = (playerPose.z / worldD) * 100;
  const arrowDeg = (-playerPose.yaw * 180) / Math.PI;
  const minimapW = 176;
  const minimapH = Math.max(76, Math.round(minimapW * (levelDef.rows / levelDef.cols)));

  const accentBorder = camcorderMode === 'async' ? 'border-[#4AF626]/45' : 'border-[#D4B450]/45';
  const accentText = camcorderMode === 'async' ? 'text-[#4AF626]' : 'text-[#D4B450]';

  return (
    <div className="fixed inset-0 pointer-events-none z-20 tech-font select-none">
      {deadEndActive && (
        <div
          className="absolute inset-0 pointer-events-none animate-pulse"
          style={{
            background:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.09) 0px, transparent 2px, rgba(212,180,80,0.08) 4px)',
          }}
        />
      )}

      {/* Top VHS bar */}
      <div className="p-4 sm:p-6 flex items-start justify-between gap-3 flex-wrap">
        <div className={`flex flex-col gap-1 bg-black/65 border ${accentBorder} px-3 py-2 text-[11px] sm:text-xs`}>
          <div className="flex items-center gap-2 text-[#FF2A2A] font-bold tracking-widest">
            <span className="w-2 h-2 bg-[#FF2A2A] animate-pulse inline-block" />
            <span>
              {BACKROOMS.recLabel} · 00:{mins}:{secs}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`${accentText} tracking-wider`}>{BACKROOMS.levels[currentLevel]}</span>
            <span className="text-[#4AF626] text-[10px]">
              {BACKROOMS.discoveredLabel}: {discoveredCount}/{totalTargets}
            </span>
          </div>
          {deadEndActive && (
            <span className="text-[#FF2A2A] text-[10px] tracking-wider">{BACKROOMS.deadEndMsg}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap justify-end">
          <div className="flex items-center bg-black/65 border border-[#2A2A2A]">
            {(['level0', 'level2', 'level37'] as const).map((lvl, idx) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`px-2 py-1.5 text-[11px] cursor-pointer ${
                  currentLevel === lvl
                    ? 'bg-[#D4B450] text-[#0A0A0A] font-bold'
                    : 'text-[#A8A8A8] hover:text-[#EAEAEA]'
                }`}
              >
                {idx === 0 ? 'L0' : idx === 1 ? 'L2' : 'L37'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenTapes}
            className="px-2.5 py-1.5 text-xs bg-black/65 border border-[#FFB000]/55 text-[#FFB000] flex items-center gap-1.5 cursor-pointer"
          >
            <Film size={13} />
            <span>
              {BACKROOMS.tapesBtn} {collectedTapes.length}/4
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleFlashlight}
            className={`px-2.5 py-1.5 text-xs bg-black/65 border ${
              flashlightOn ? 'border-[#D4B450] text-[#D4B450]' : 'border-[#2A2A2A] text-[#8E8E8E]'
            } flex items-center gap-1.5 cursor-pointer`}
          >
            <Flashlight size={13} />
            <span className="hidden lg:inline">
              {flashlightOn ? BACKROOMS.flashlightOn : BACKROOMS.flashlightOff}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleCamcorderMode}
            className={`px-2.5 py-1.5 text-xs bg-black/65 border ${accentBorder} ${accentText} flex items-center gap-1.5 cursor-pointer`}
          >
            <Camera size={13} />
            <span className="hidden md:inline">
              {BACKROOMS.camModes[currentLevel][camcorderMode]}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMinimap}
            className={`px-2.5 py-1.5 text-xs bg-black/65 border ${
              showMinimap ? accentBorder : 'border-[#2A2A2A]'
            } ${showMinimap ? accentText : 'text-[#8E8E8E]'} flex items-center gap-1.5 cursor-pointer`}
          >
            <MapIcon size={13} />
            <span className="hidden lg:inline">{BACKROOMS.radarLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
            className={`px-2.5 py-1.5 text-xs bg-black/65 border ${accentBorder} ${accentText} cursor-pointer`}
          >
            {lang === 'vi' ? 'VN' : 'US'}
          </button>

          <div className={`px-2 py-1 bg-black/65 border ${accentBorder} flex items-center gap-2`}>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={BACKROOMS.muteLabel}
              className="text-[#EAEAEA] flex items-center cursor-pointer"
            >
              {muted || volume <= 0.001 ? (
                <VolumeX size={14} className="text-[#FF2A2A]" />
              ) : (
                <Volume2 size={14} className="text-[#4AF626]" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(volume * 100)}
              onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
              aria-label={BACKROOMS.muteLabel}
              className="w-14 sm:w-16 accent-[#4AF626] cursor-pointer h-1"
            />
          </div>

          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 text-xs bg-black/65 border border-[#4AF626]/70 text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">{BACKROOMS.exitBtn}</span>
          </button>
        </div>
      </div>

      {/* Pickup / Event Toast */}
      {toastMsg && (
        <div className="mx-auto w-fit px-4 py-1.5 bg-black/80 border border-[#FFB000] text-[#FFB000] text-xs tracking-wider uppercase">
          {toastMsg}
        </div>
      )}

      {/* Dynamic A-Sync Floor Minimap */}
      {showMinimap && !hasModalOpen && (
        <div
          className={`hidden sm:flex flex-col gap-1.5 absolute bottom-14 right-4 sm:right-6 bg-black/75 border ${accentBorder} p-2.5`}
        >
          <div
            className="relative bg-[#0b0b08] border border-[#2A2A2A] overflow-hidden"
            style={{ width: `${minimapW}px`, height: `${minimapH}px` }}
          >
            <div
              className="grid w-full h-full"
              style={{
                gridTemplateColumns: `repeat(${levelDef.cols}, 1fr)`,
                gridTemplateRows: `repeat(${levelDef.rows}, 1fr)`,
              }}
            >
              {levelDef.grid.flatMap((rowStr, rIdx) =>
                rowStr.split('').map((cell, cIdx) => (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    className={
                      cell === '#'
                        ? currentLevel === 'level37'
                          ? 'bg-[#8ecad4]/65'
                          : 'bg-[#6e602e]/65'
                        : cell === 'P'
                        ? currentLevel === 'level37'
                          ? 'bg-[#e7f4f5]/85'
                          : 'bg-[#c9b45b]/80'
                        : cell === '?'
                        ? 'bg-[#FF2A2A]/35'
                        : 'bg-transparent'
                    }
                  />
                ))
              )}
            </div>

            {currentLevel === 'level0' &&
              PROJECT_ANCHORS.map((p) => (
                <span
                  key={p.projectId}
                  className="absolute w-1.5 h-1.5 bg-[#FFB000] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${(p.x / worldW) * 100}%`, top: `${(p.z / worldD) * 100}%` }}
                />
              ))}

            {currentLevel === 'level0' &&
              [
                { id: 'A', pos: LANDMARK_POSITIONS.aboutDesk, color: 'text-[#D4B450]' },
                { id: 'K', pos: LANDMARK_POSITIONS.skillsRack, color: 'text-[#4AF626]' },
                { id: 'T', pos: LANDMARK_POSITIONS.retroTv, color: 'text-[#3DF5C8]' },
                { id: 'L', pos: LANDMARK_POSITIONS.loreWall, color: 'text-[#FFB000]' },
                { id: 'C', pos: LANDMARK_POSITIONS.certificatesBoard, color: 'text-[#EAEAEA]' },
                { id: 'X', pos: LANDMARK_POSITIONS.exitDoor, color: 'text-[#4AF626]' },
              ].map((m) => (
                <span
                  key={m.id}
                  className={`absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 ${m.color}`}
                  style={{ left: `${(m.pos.x / worldW) * 100}%`, top: `${(m.pos.z / worldD) * 100}%` }}
                >
                  {m.id}
                </span>
              ))}

            {currentLevel === 'level2' && (
              <>
                <span
                  className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 text-[#FFB000]"
                  style={{
                    left: `${(LEVEL2_LANDMARKS.sreConsole.x / worldW) * 100}%`,
                    top: `${(LEVEL2_LANDMARKS.sreConsole.z / worldD) * 100}%`,
                  }}
                >
                  S
                </span>
                <span
                  className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 text-[#4AF626]"
                  style={{
                    left: `${(LEVEL2_LANDMARKS.breakerPanel.x / worldW) * 100}%`,
                    top: `${(LEVEL2_LANDMARKS.breakerPanel.z / worldD) * 100}%`,
                  }}
                >
                  B
                </span>
              </>
            )}

            {currentLevel === 'level37' && (
              <>
                <span
                  className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 text-[#3DF5C8]"
                  style={{
                    left: `${(LEVEL37_LANDMARKS.pedestal.x / worldW) * 100}%`,
                    top: `${(LEVEL37_LANDMARKS.pedestal.z / worldD) * 100}%`,
                  }}
                >
                  A
                </span>
                <span
                  className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 text-[#FFB000]"
                  style={{
                    left: `${(LEVEL37_LANDMARKS.poolRadio.x / worldW) * 100}%`,
                    top: `${(LEVEL37_LANDMARKS.poolRadio.z / worldD) * 100}%`,
                  }}
                >
                  R
                </span>
                <span
                  className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2 text-[#4AF626]"
                  style={{
                    left: `${(LEVEL37_LANDMARKS.exitDoor.x / worldW) * 100}%`,
                    top: `${(LEVEL37_LANDMARKS.exitDoor.z / worldD) * 100}%`,
                  }}
                >
                  X
                </span>
              </>
            )}

            {levelDef.arcades.map((arcade) => (
              <span
                key={arcade.game}
                className="absolute text-[9px] font-bold leading-none -translate-x-1/2 -translate-y-1/2"
                style={{
                  color: arcade.accentHex,
                  left: `${(arcade.x / worldW) * 100}%`,
                  top: `${(arcade.z / worldD) * 100}%`,
                }}
              >
                G
              </span>
            ))}

            {levelDef.portals.map((portal) => (
              <span
                key={portal.id}
                className="absolute w-2 h-2 border border-white -translate-x-1/2 -translate-y-1/2"
                style={{
                  backgroundColor: portal.accentHex,
                  left: `${(portal.x / worldW) * 100}%`,
                  top: `${(portal.z / worldD) * 100}%`,
                }}
              />
            ))}

            {levelDef.tapes
              .filter((tp) => !collectedTapes.includes(tp.id))
              .map((tp) => (
                <span
                  key={tp.id}
                  className="absolute w-1.5 h-1.5 rounded-full bg-[#FFB000] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${(tp.x / worldW) * 100}%`, top: `${(tp.z / worldD) * 100}%` }}
                />
              ))}

            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[#FF2A2A] font-bold text-[11px] leading-none"
              style={{
                left: `${playerPctX}%`,
                top: `${playerPctZ}%`,
                transform: `translate(-50%, -50%) rotate(${arrowDeg}deg)`,
              }}
            >
              ▲
            </div>
          </div>
          <span className="text-[9px] text-[#8E8E8E] tracking-tight">{BACKROOMS.minimapLegend}</span>
        </div>
      )}

      {/* Center Reticle + Interact Prompt */}
      {!hasModalOpen && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div
            className={`w-2 h-2 border transition-transform duration-100 ${
              hoverTarget
                ? 'border-[#4AF626] bg-[#4AF626]/60 scale-150'
                : 'border-[#D4B450]/80 bg-transparent'
            }`}
          />
          {hoverTarget && (
            <div className="mt-4 px-3 py-1.5 bg-black/85 border border-[#4AF626] text-[#4AF626] text-xs tracking-wider uppercase">
              {hoverTarget.kind === 'portal' || hoverTarget.kind === 'tape'
                ? `[E / CLICK] ${hoverLabel}`
                : `${BACKROOMS.inspectPrefix}: ${hoverLabel}`}
            </div>
          )}
        </div>
      )}

      {/* Non-blocking Pointer Lock Hint Pill */}
      {!isTouchDevice && !pointerLocked && !hasModalOpen && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onResumeLock}
            className={`px-3.5 py-1.5 bg-black/75 border ${accentBorder} ${accentText} text-[11px] tracking-wider hover:bg-black cursor-pointer whitespace-nowrap`}
          >
            {BACKROOMS.clickToLock}
          </button>
        </div>
      )}

      {/* Bottom Controls Hint */}
      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
        {isTouchDevice && !hasModalOpen ? (
          <>
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 bg-black/55 p-2 border border-[#D4B450]/40">
              <div />
              <button
                type="button"
                onPointerDown={() => updateTouch({ moveY: 1 })}
                onPointerUp={() => updateTouch({ moveY: 0 })}
                onPointerCancel={() => updateTouch({ moveY: 0 })}
                onPointerLeave={() => updateTouch({ moveY: 0 })}
                className="w-11 h-11 bg-[#1B1A12]/90 border border-[#D4B450]/50 text-[#EAEAEA] flex items-center justify-center active:bg-[#D4B450] active:text-black"
                aria-label="Forward"
              >
                <ArrowUp size={18} />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => updateTouch({ moveX: -1 })}
                onPointerUp={() => updateTouch({ moveX: 0 })}
                onPointerCancel={() => updateTouch({ moveX: 0 })}
                onPointerLeave={() => updateTouch({ moveX: 0 })}
                className="w-11 h-11 bg-[#1B1A12]/90 border border-[#D4B450]/50 text-[#EAEAEA] flex items-center justify-center active:bg-[#D4B450] active:text-black"
                aria-label="Left"
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                onPointerDown={() => updateTouch({ moveY: -1 })}
                onPointerUp={() => updateTouch({ moveY: 0 })}
                onPointerCancel={() => updateTouch({ moveY: 0 })}
                onPointerLeave={() => updateTouch({ moveY: 0 })}
                className="w-11 h-11 bg-[#1B1A12]/90 border border-[#D4B450]/50 text-[#EAEAEA] flex items-center justify-center active:bg-[#D4B450] active:text-black"
                aria-label="Backward"
              >
                <ArrowDown size={18} />
              </button>
              <button
                type="button"
                onPointerDown={() => updateTouch({ moveX: 1 })}
                onPointerUp={() => updateTouch({ moveX: 0 })}
                onPointerCancel={() => updateTouch({ moveX: 0 })}
                onPointerLeave={() => updateTouch({ moveX: 0 })}
                className="w-11 h-11 bg-[#1B1A12]/90 border border-[#D4B450]/50 text-[#EAEAEA] flex items-center justify-center active:bg-[#D4B450] active:text-black"
                aria-label="Right"
              >
                <ArrowRight size={18} />
              </button>
            </div>

            {hoverTarget && (
              <button
                type="button"
                onClick={onInteract}
                className="pointer-events-auto px-4 py-3 bg-[#4AF626] text-[#0A0A0A] font-bold text-xs uppercase tracking-wider"
              >
                {hoverLabel}
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-1.5 items-start">
            {ENABLE_RETRO_RADIO && !hasModalOpen && (
              <div
                className={`pointer-events-auto flex items-center gap-2 bg-black/75 border ${accentBorder} px-2.5 py-1 text-[11px]`}
              >
                <Radio
                  size={12}
                  className={musicPlaying ? 'text-[#4AF626] animate-pulse' : 'text-[#8E8E8E]'}
                />
                <button
                  type="button"
                  onClick={onOpenRetroTv}
                  className="text-[#EAEAEA] hover:text-[#4AF626] max-w-[180px] sm:max-w-[230px] truncate text-left cursor-pointer"
                >
                  {BACKROOMS_MUSIC_TRACKS[musicTrackIndex]?.channel} ·{' '}
                  {BACKROOMS_MUSIC_TRACKS[musicTrackIndex]?.title}
                </button>
                <button
                  type="button"
                  onClick={onPrevTrack}
                  aria-label="Previous track"
                  className="text-[#A8A8A8] hover:text-[#EAEAEA] cursor-pointer"
                >
                  <SkipBack size={12} />
                </button>
                <button
                  type="button"
                  onClick={onToggleRadioPlay}
                  aria-label="Toggle music"
                  className="text-[#4AF626] hover:text-white cursor-pointer"
                >
                  {musicPlaying ? <Pause size={12} /> : <Play size={12} />}
                </button>
                <button
                  type="button"
                  onClick={onNextTrack}
                  aria-label="Next track"
                  className="text-[#A8A8A8] hover:text-[#EAEAEA] cursor-pointer"
                >
                  <SkipForward size={12} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={musicMuted ? 0 : Math.round(musicVolume * 100)}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                  aria-label="Music volume"
                  className="w-12 accent-[#D4B450] cursor-pointer h-1 hidden sm:block"
                />
                <span className="text-[9px] text-[#8E8E8E] hidden md:inline">[R]</span>
              </div>
            )}
            <div className="bg-black/60 border border-[#D4B450]/30 px-3 py-1.5 text-[11px] text-[#CFCFCF]">
              {isTouchDevice ? BACKROOMS.mobileHint : BACKROOMS.controlsHint}
            </div>
          </div>
        )}
      </div>

      {touchState.sprint && null}
    </div>
  );
}
