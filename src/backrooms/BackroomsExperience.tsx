import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertTriangle, LogOut } from 'lucide-react';
import { getTranslations } from '../constants';
import { useLanguage } from '../context/LanguageContext';
import { BackroomsAudio } from './audio';
import BackroomsHUD from './BackroomsHUD';
import { BackroomsScene } from './BackroomsScene';
import InspectModal from './InspectModal';
import TapeDrawer from './TapeDrawer';
import { LEVELS, PROJECT_ANCHORS } from './levels';
import { readAudioVolume, readCollectedTapes, writeAudioVolume, writeCollectedTapes } from './storage';
import type { CamcorderMode, InteractTarget, LevelId, MobileInputState, PlayerPose } from './types';

interface BackroomsExperienceProps {
  onExit: () => void;
}

function targetKey(target: InteractTarget): string {
  return target.kind === 'project' ? `project:${target.projectId}` : target.kind;
}

export default function BackroomsExperience({ onExit }: BackroomsExperienceProps) {
  const { lang } = useLanguage();
  const { PROJECTS_DATA, BACKROOMS } = getTranslations(lang);
  const reduceMotion = useReducedMotion() ?? false;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BackroomsScene | null>(null);
  const audioRef = useRef<BackroomsAudio | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [currentLevel, setCurrentLevel] = useState<LevelId>('level0');
  const [pointerLocked, setPointerLocked] = useState(false);
  const [hoverTarget, setHoverTarget] = useState<InteractTarget | null>(null);
  const [activeTarget, setActiveTarget] = useState<InteractTarget | null>(null);
  const [tapesOpen, setTapesOpen] = useState(false);
  const [volume, setVolume] = useState(() => readAudioVolume());
  const [muted, setMuted] = useState(() => readAudioVolume() <= 0.001);
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [camcorderMode, setCamcorderMode] = useState<CamcorderMode>('vhs');
  const [showMinimap, setShowMinimap] = useState(true);
  const [lightsStabilized, setLightsStabilized] = useState(false);
  const [deadEndActive, setDeadEndActive] = useState(false);
  const [playerPose, setPlayerPose] = useState<PlayerPose>(LEVELS.level0.spawn);
  const [discoveredKeys, setDiscoveredKeys] = useState<string[]>([]);
  const [collectedTapes, setCollectedTapes] = useState<string[]>(() => readCollectedTapes());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [isTouchDevice] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const handleWarpLevel = useCallback(
    (level: LevelId) => {
      sceneRef.current?.loadLevel(level);
      setCurrentLevel(level);
      audioRef.current?.playChime([390, 580]);
      showToast(BACKROOMS.levels[level]);
      if (!isTouchDevice) {
        sceneRef.current?.setPaused(false);
        sceneRef.current?.requestPointerLock();
      }
    },
    [BACKROOMS.levels, isTouchDevice, showToast]
  );

  const handleToggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.start();
    audio.resume();
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    setMuted(nextMuted);
    setVolume(audio.getVolume());
    writeAudioVolume(audio.getVolume());
  }, []);

  const handleChangeVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    writeAudioVolume(clamped);
    const audio = audioRef.current;
    if (audio) {
      audio.start();
      audio.resume();
      audio.setVolume(clamped);
    }
    setMuted(clamped <= 0.001);
  }, []);

  const handleToggleFlashlight = useCallback(() => {
    setFlashlightOn((prev) => {
      const next = !prev;
      sceneRef.current?.setFlashlight(next);
      return next;
    });
  }, []);

  const handleToggleCamcorderMode = useCallback(() => {
    setCamcorderMode((prev) => {
      const next: CamcorderMode = prev === 'vhs' ? 'async' : 'vhs';
      sceneRef.current?.setCamcorderMode(next);
      return next;
    });
  }, []);

  const handleToggleMinimap = useCallback(() => {
    setShowMinimap((prev) => !prev);
  }, []);

  const handleBreakerSolved = useCallback(() => {
    setLightsStabilized(true);
    sceneRef.current?.setLightsStabilized(true);
    audioRef.current?.playChime([330, 440, 660]);
    showToast(BACKROOMS.breakerSolved);
  }, [BACKROOMS.breakerSolved, showToast]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const audio = new BackroomsAudio(volume);
    audioRef.current = audio;

    try {
      const scene = new BackroomsScene(
        container,
        PROJECTS_DATA,
        audio,
        {
          onHoverTarget: (target) => setHoverTarget(target),
          onInteract: (target) => {
            if (target.kind === 'portal') {
              scene.loadLevel(target.targetLevel);
              setCurrentLevel(target.targetLevel);
              audio.playChime([390, 580]);
              showToast(BACKROOMS.levels[target.targetLevel]);
              return;
            }
            if (target.kind === 'tape') {
              scene.removeTapeMesh(target.tapeId);
              audio.playChime([520, 780]);
              setCollectedTapes((prev) => {
                if (prev.includes(target.tapeId)) return prev;
                const next = [...prev, target.tapeId];
                writeCollectedTapes(next);
                return next;
              });
              showToast(`+ ${target.tapeId.toUpperCase()} COLLECTED`);
              return;
            }
            const key = targetKey(target);
            setDiscoveredKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
            setActiveTarget(target);
          },
          onPointerLockChange: (locked) => setPointerLocked(locked),
          onDeadEndChange: (inside) => setDeadEndActive(inside),
          onToggleMute: handleToggleMute,
          onToggleFlashlight: (enabled) => setFlashlightOn(enabled),
          onToggleCamcorderMode: handleToggleCamcorderMode,
          onToggleMinimap: handleToggleMinimap,
          onPoseChange: (pose) => setPlayerPose(pose),
          onContextLost: () => setWebglError(true),
        },
        reduceMotion,
        collectedTapes
      );
      sceneRef.current = scene;

      audio.start();
      audio.resume();
    } catch {
      window.setTimeout(() => setWebglError(true), 0);
    }

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      sceneRef.current?.dispose();
      sceneRef.current = null;
      audioRef.current?.dispose();
      audioRef.current = null;
    };
    // Mount WebGL world once per entry; modals read live lang from context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCloseModal = useCallback((relockPointer: boolean) => {
    setActiveTarget(null);
    if (relockPointer) {
      sceneRef.current?.setPaused(false);
      sceneRef.current?.requestPointerLock();
    }
  }, []);

  const handleCloseTapes = useCallback((relockPointer: boolean) => {
    setTapesOpen(false);
    if (relockPointer) {
      sceneRef.current?.setPaused(false);
      sceneRef.current?.requestPointerLock();
    }
  }, []);

  useEffect(() => {
    sceneRef.current?.setPaused(activeTarget !== null || tapesOpen);
  }, [activeTarget, tapesOpen]);

  const handleMobileInputChange = useCallback((next: MobileInputState) => {
    sceneRef.current?.setMobileInput(next);
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 bg-[#0A0A0A] text-[#EAEAEA] flex items-center justify-center p-6 tech-font">
        <div className="max-w-md w-full border-2 border-[#FF2A2A] bg-[#141414] p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[#FF2A2A] text-sm font-bold">
            <AlertTriangle size={18} />
            <span>{BACKROOMS.webglErrorTitle}</span>
          </div>
          <p className="text-xs text-[#A8A8A8] leading-relaxed">{BACKROOMS.webglErrorDesc}</p>
          <button
            type="button"
            onClick={onExit}
            className="btn-tactical border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] hover:border-[#4AF626] inline-flex items-center justify-center gap-2"
          >
            <LogOut size={14} />
            <span>{BACKROOMS.exitBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  const hasModalOpen = activeTarget !== null || tapesOpen;

  return (
    <div className="fixed inset-0 bg-[#1c170b] overflow-hidden">
      <div ref={containerRef} className="w-full h-full cursor-crosshair" />

      <div
        className="fixed inset-0 pointer-events-none z-10"
        style={{
          background:
            currentLevel === 'level37'
              ? 'radial-gradient(ellipse at center, transparent 60%, rgba(16, 62, 72, 0.38) 100%)'
              : camcorderMode === 'async'
              ? 'radial-gradient(ellipse at center, transparent 50%, rgba(4, 18, 16, 0.62) 100%)'
              : 'radial-gradient(ellipse at center, transparent 50%, rgba(0, 0, 0, 0.58) 100%)',
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none z-10 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 0, 0, 0.35) 2px, rgba(0, 0, 0, 0.35) 4px)',
        }}
      />

      <BackroomsHUD
        currentLevel={currentLevel}
        pointerLocked={pointerLocked}
        isTouchDevice={isTouchDevice}
        hasModalOpen={hasModalOpen}
        muted={muted}
        volume={volume}
        flashlightOn={flashlightOn}
        camcorderMode={camcorderMode}
        showMinimap={showMinimap}
        deadEndActive={deadEndActive}
        playerPose={playerPose}
        discoveredCount={discoveredKeys.length}
        totalTargets={PROJECT_ANCHORS.length + 6}
        collectedTapes={collectedTapes}
        toastMsg={toastMsg}
        hoverTarget={hoverTarget}
        onSelectLevel={handleWarpLevel}
        onOpenTapes={() => setTapesOpen(true)}
        onToggleMute={handleToggleMute}
        onChangeVolume={handleChangeVolume}
        onToggleFlashlight={handleToggleFlashlight}
        onToggleCamcorderMode={handleToggleCamcorderMode}
        onToggleMinimap={handleToggleMinimap}
        onExit={onExit}
        onInteract={() => sceneRef.current?.triggerCurrentInteract()}
        onResumeLock={() => {
          audioRef.current?.start();
          audioRef.current?.resume();
          sceneRef.current?.requestPointerLock();
        }}
        onMobileInputChange={handleMobileInputChange}
      />

      {activeTarget && (
        <InspectModal
          target={activeTarget}
          lightsStabilized={lightsStabilized}
          discoveredCount={discoveredKeys.length}
          collectedTapesCount={collectedTapes.length}
          onBreakerSolved={handleBreakerSolved}
          onWarpLevel={handleWarpLevel}
          onClose={handleCloseModal}
          onExitBackrooms={onExit}
        />
      )}

      {tapesOpen && (
        <TapeDrawer collectedTapes={collectedTapes} onClose={handleCloseTapes} />
      )}
    </div>
  );
}
