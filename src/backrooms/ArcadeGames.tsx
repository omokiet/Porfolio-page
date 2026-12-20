import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';

interface ArcadeGameProps {
  lang: 'vi' | 'en';
}

export function PongGame({ lang }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ up: boolean; down: boolean }>({ up: false, down: false });
  const [scores, setScores] = useState({ player: 0, cpu: 0 });
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        e.stopPropagation();
        keysRef.current.up = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        e.stopPropagation();
        keysRef.current.down = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let py = H / 2 - 24;
    let cy = H / 2 - 24;
    const padH = 48;
    const padW = 8;
    let bx = W / 2;
    let by = H / 2;
    let vx = 175;
    let vy = 110;
    let last = performance.now();
    let raf = 0;

    const resetBall = (dir: number) => {
      bx = W / 2;
      by = H / 2;
      vx = dir * 180;
      vy = (Math.random() > 0.5 ? 1 : -1) * (95 + Math.random() * 55);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      if (keysRef.current.up) py -= 220 * dt;
      if (keysRef.current.down) py += 220 * dt;
      py = Math.max(6, Math.min(H - padH - 6, py));

      const targetCpu = by - padH / 2;
      cy += Math.sign(targetCpu - cy) * Math.min(Math.abs(targetCpu - cy), 155 * dt);
      cy = Math.max(6, Math.min(H - padH - 6, cy));

      bx += vx * dt;
      by += vy * dt;

      if (by <= 6 || by >= H - 6) {
        vy *= -1;
        by = Math.max(6, Math.min(H - 6, by));
      }

      if (bx <= 18 + padW && bx >= 12 && by >= py && by <= py + padH) {
        vx = Math.abs(vx) * 1.04;
        vy += ((by - (py + padH / 2)) / (padH / 2)) * 90;
      } else if (bx >= W - 18 - padW && bx <= W - 12 && by >= cy && by <= cy + padH) {
        vx = -Math.abs(vx) * 1.04;
        vy += ((by - (cy + padH / 2)) / (padH / 2)) * 90;
      }

      if (bx < 0) {
        setScores((s) => ({ ...s, cpu: s.cpu + 1 }));
        resetBall(1);
      } else if (bx > W) {
        setScores((s) => ({ ...s, player: s.player + 1 }));
        resetBall(-1);
      }

      ctx.fillStyle = '#090b07';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255, 176, 0, 0.28)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#4AF626';
      ctx.fillRect(14, py, padW, padH);
      ctx.fillStyle = '#FFB000';
      ctx.fillRect(W - 14 - padW, cy, padW, padH);
      ctx.fillStyle = '#EAEAEA';
      ctx.fillRect(bx - 4, by - 4, 8, 8);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [resetTick]);

  return (
    <div className="flex flex-col items-center gap-4 bg-[#0B0C08] border border-[#2F2D1E] p-4">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="text-[#FFB000] font-bold">
          KV31 PONG // YOU {scores.player} : {scores.cpu} A-SYNC
        </span>
        <button
          type="button"
          onClick={() => {
            setScores({ player: 0, cpu: 0 });
            setResetTick((t) => t + 1);
          }}
          className="px-2 py-1 border border-[#2F2D1E] text-[#D4B450] hover:border-[#D4B450] flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>RESET</span>
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={340}
        height={210}
        className="border-2 border-[#FFB000]/60 block max-w-full"
      />

      <div className="flex gap-3 sm:hidden">
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.up = true;
          }}
          onPointerUp={() => {
            keysRef.current.up = false;
          }}
          onPointerLeave={() => {
            keysRef.current.up = false;
          }}
          className="w-12 h-10 border border-[#FFB000]/60 text-[#FFB000] flex items-center justify-center"
          aria-label="Paddle Up"
        >
          <ArrowUp size={16} />
        </button>
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.down = true;
          }}
          onPointerUp={() => {
            keysRef.current.down = false;
          }}
          onPointerLeave={() => {
            keysRef.current.down = false;
          }}
          className="w-12 h-10 border border-[#FFB000]/60 text-[#FFB000] flex items-center justify-center"
          aria-label="Paddle Down"
        >
          <ArrowDown size={16} />
        </button>
      </div>

      <span className="text-[11px] text-[#8E8E8E]">
        {lang === 'vi' ? 'Dùng W/S hoặc Mũi tên Lên/Xuống.' : 'Use W/S or Up/Down arrows.'}
      </span>
    </div>
  );
}

export function BreakoutGame({ lang }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [resetTick, setResetTick] = useState(0);

  const restart = useCallback(() => {
    setScore(0);
    setStatus('playing');
    setResetTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        e.stopPropagation();
        keysRef.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let padX = W / 2 - 34;
    const padW = 68;
    let bx = W / 2;
    let by = H - 36;
    let vx = 145;
    let vy = -165;

    const cols = 8;
    const rows = 4;
    const brickW = 36;
    const brickH = 12;
    const bricks: { x: number; y: number; alive: boolean; color: string }[] = [];
    const palette = ['#3DF5C8', '#7CEEF5', '#D4B450', '#EAEAEA'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: 14 + c * (brickW + 4),
          y: 22 + r * (brickH + 5),
          alive: true,
          color: palette[r],
        });
      }
    }

    let last = performance.now();
    let raf = 0;
    let done = false;

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      if (!done) {
        if (keysRef.current.left) padX -= 250 * dt;
        if (keysRef.current.right) padX += 250 * dt;
        padX = Math.max(6, Math.min(W - padW - 6, padX));

        bx += vx * dt;
        by += vy * dt;

        if (bx <= 5 || bx >= W - 5) {
          vx *= -1;
          bx = Math.max(5, Math.min(W - 5, bx));
        }
        if (by <= 5) {
          vy = Math.abs(vy);
          by = 5;
        }

        if (by >= H - 22 && by <= H - 12 && bx >= padX && bx <= padX + padW && vy > 0) {
          const offset = (bx - (padX + padW / 2)) / (padW / 2);
          vx = offset * 210;
          vy = -Math.abs(vy);
        }

        for (const br of bricks) {
          if (!br.alive) continue;
          if (bx >= br.x && bx <= br.x + brickW && by >= br.y && by <= br.y + brickH) {
            br.alive = false;
            vy *= -1;
            setScore((s) => s + 10);
            break;
          }
        }

        if (bricks.every((b) => !b.alive)) {
          done = true;
          setStatus('won');
        } else if (by > H + 6) {
          done = true;
          setStatus('lost');
        }
      }

      ctx.fillStyle = '#071316';
      ctx.fillRect(0, 0, W, H);

      for (const br of bricks) {
        if (!br.alive) continue;
        ctx.fillStyle = br.color;
        ctx.fillRect(br.x, br.y, brickW, brickH);
      }

      ctx.fillStyle = '#3DF5C8';
      ctx.fillRect(padX, H - 18, padW, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [resetTick]);

  return (
    <div className="flex flex-col items-center gap-4 bg-[#0B0C08] border border-[#2F2D1E] p-4">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="text-[#3DF5C8] font-bold">SUBLIMITY BREAKOUT // SCORE: {score}</span>
        <button
          type="button"
          onClick={restart}
          className="px-2 py-1 border border-[#2F2D1E] text-[#3DF5C8] hover:border-[#3DF5C8] flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>RESET</span>
        </button>
      </div>

      <div className="relative border-2 border-[#3DF5C8]/60">
        <canvas ref={canvasRef} width={344} height={220} className="block max-w-full" />
        {status !== 'playing' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-3">
            <span className="text-sm font-bold text-[#3DF5C8]">
              {status === 'won' ? 'ALL TILES CLEARED!' : 'DROPPED BELOW POOL!'}
            </span>
            <button
              type="button"
              onClick={restart}
              className="btn-tactical border-[#3DF5C8] text-[#3DF5C8] hover:bg-[#3DF5C8] hover:text-[#0A0A0A]"
            >
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-3 sm:hidden">
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.left = true;
          }}
          onPointerUp={() => {
            keysRef.current.left = false;
          }}
          onPointerLeave={() => {
            keysRef.current.left = false;
          }}
          className="w-12 h-10 border border-[#3DF5C8]/60 text-[#3DF5C8] flex items-center justify-center"
          aria-label="Paddle Left"
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.right = true;
          }}
          onPointerUp={() => {
            keysRef.current.right = false;
          }}
          onPointerLeave={() => {
            keysRef.current.right = false;
          }}
          className="w-12 h-10 border border-[#3DF5C8]/60 text-[#3DF5C8] flex items-center justify-center"
          aria-label="Paddle Right"
        >
          <ArrowRight size={16} />
        </button>
      </div>

      <span className="text-[11px] text-[#8E8E8E]">
        {lang === 'vi' ? 'Dùng A/D hoặc Mũi tên Trái/Phải.' : 'Use A/D or Left/Right arrows.'}
      </span>
    </div>
  );
}
