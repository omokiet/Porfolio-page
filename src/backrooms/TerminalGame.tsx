import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw, Terminal } from 'lucide-react';
import { USER_INFO_SAFE_KEY_HIGH_SCORE, readHighScore, writeHighScore } from './storage';
import type { LevelId } from './types';

interface TerminalGameProps {
  lang: 'vi' | 'en';
  initialMode?: 'shell' | 'snake';
  onWarpLevel: (level: LevelId) => void;
  onExitBackrooms: () => void;
}

const GRID_W = 18;
const GRID_H = 14;
const CELL = 16;

interface Point {
  x: number;
  y: number;
}

function randomFood(snake: readonly Point[]): Point {
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(Math.random() * GRID_W);
    const y = Math.floor(Math.random() * GRID_H);
    if (!snake.some((s) => s.x === x && s.y === y)) {
      return { x, y };
    }
  }
  return { x: 2, y: 2 };
}

export default function TerminalGame({
  lang,
  initialMode = 'shell',
  onWarpLevel,
  onExitBackrooms,
}: TerminalGameProps) {
  const [mode, setMode] = useState<'shell' | 'snake'>(initialMode);
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<string[]>([
    'A-SYNC DOS v1.96 — KV31 WORKSTATION',
    lang === 'vi'
      ? 'Gõ "help" để xem lệnh, hoặc "snake" để chơi game.'
      : 'Type "help" for commands, or "snake" to launch mini-game.',
  ]);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => readHighScore(USER_INFO_SAFE_KEY_HIGH_SCORE));
  const [gameOver, setGameOver] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snakeRef = useRef<Point[]>([
    { x: 8, y: 7 },
    { x: 7, y: 7 },
    { x: 6, y: 7 },
  ]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const nextDirRef = useRef<Point>({ x: 1, y: 0 });
  const foodRef = useRef<Point>({ x: 13, y: 7 });
  const inputRef = useRef<HTMLInputElement | null>(null);

  const startSnake = useCallback(() => {
    const initial = [
      { x: 8, y: 7 },
      { x: 7, y: 7 },
      { x: 6, y: 7 },
    ];
    snakeRef.current = initial;
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    foodRef.current = randomFood(initial);
    setScore(0);
    setGameOver(false);
    setMode('snake');
  }, []);

  const setDirection = useCallback((dx: number, dy: number) => {
    const cur = dirRef.current;
    if (cur.x + dx === 0 && cur.y + dy === 0) return;
    nextDirRef.current = { x: dx, y: dy };
  }, []);

  useEffect(() => {
    if (mode === 'shell') {
      inputRef.current?.focus();
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'snake') return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        e.stopPropagation();
        setDirection(0, -1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        e.stopPropagation();
        setDirection(0, 1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        setDirection(-1, 0);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        e.stopPropagation();
        setDirection(1, 0);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, setDirection]);

  useEffect(() => {
    if (mode !== 'snake') return;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#090b07';
      ctx.fillRect(0, 0, GRID_W * CELL, GRID_H * CELL);

      ctx.strokeStyle = 'rgba(74, 246, 38, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= GRID_W; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, GRID_H * CELL);
        ctx.stroke();
      }
      for (let y = 0; y <= GRID_H; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(GRID_W * CELL, y * CELL);
        ctx.stroke();
      }

      const food = foodRef.current;
      ctx.fillStyle = '#FFB000';
      ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);

      snakeRef.current.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#4AF626' : '#2ea618';
        ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      });
    };

    draw();
    if (gameOver) return;

    const timer = window.setInterval(() => {
      const dir = nextDirRef.current;
      dirRef.current = dir;
      const head = snakeRef.current[0];
      const nextHead = { x: head.x + dir.x, y: head.y + dir.y };

      const hitWall =
        nextHead.x < 0 || nextHead.x >= GRID_W || nextHead.y < 0 || nextHead.y >= GRID_H;
      const hitSelf = snakeRef.current.some((s) => s.x === nextHead.x && s.y === nextHead.y);

      if (hitWall || hitSelf) {
        setGameOver(true);
        return;
      }

      const ateFood = nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
      const nextSnake = ateFood
        ? [nextHead, ...snakeRef.current]
        : [nextHead, ...snakeRef.current.slice(0, -1)];
      snakeRef.current = nextSnake;

      if (ateFood) {
        foodRef.current = randomFood(nextSnake);
        setScore((prev) => {
          const nextScore = prev + 10;
          setHighScore((prevHi) => {
            const best = Math.max(prevHi, nextScore);
            writeHighScore(USER_INFO_SAFE_KEY_HIGH_SCORE, best);
            return best;
          });
          return nextScore;
        });
      }
      draw();
    }, 125);

    return () => window.clearInterval(timer);
  }, [mode, gameOver]);

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    const nextOut: string[] = [`> ${raw}`];
    if (cmd === 'help') {
      nextOut.push(
        'Commands: help | ls | whoami | cat cv | snake | level 0|2|37 | clear | exit'
      );
    } else if (cmd === 'ls') {
      nextOut.push('cv-devops.pdf   cv-backend.pdf   snake.exe   thresholds/');
    } else if (cmd === 'whoami') {
      nextOut.push('kietcvt — DevOps / Backend Engineer @ HCMUE (GPA 3.17)');
    } else if (cmd === 'cat cv') {
      nextOut.push('Switch to DOSSIER tab to open cv-devops.pdf or cv-backend.pdf.');
    } else if (cmd === 'clear') {
      setLines([]);
      setInput('');
      return;
    } else if (cmd === 'snake') {
      setLines((prev) => [...prev, ...nextOut]);
      setInput('');
      startSnake();
      return;
    } else if (cmd === 'level 0' || cmd === 'level0') {
      onWarpLevel('level0');
      return;
    } else if (cmd === 'level 2' || cmd === 'level2') {
      onWarpLevel('level2');
      return;
    } else if (cmd === 'level 37' || cmd === 'level37') {
      onWarpLevel('level37');
      return;
    } else if (cmd === 'exit') {
      onExitBackrooms();
      return;
    } else {
      nextOut.push(`Unknown command: "${cmd}". Type "help".`);
    }

    setLines((prev) => [...prev.slice(-18), ...nextOut]);
    setInput('');
  };

  if (mode === 'snake') {
    return (
      <div className="flex flex-col items-center gap-4 bg-[#0B0C08] border border-[#2F2D1E] p-4">
        <div className="w-full flex items-center justify-between text-xs">
          <span className="text-[#4AF626] font-bold">
            SNAKE.EXE // SCORE: {score} · BEST: {highScore}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startSnake}
              className="px-2 py-1 border border-[#2F2D1E] text-[#D4B450] hover:border-[#D4B450] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>RESET</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('shell')}
              className="px-2 py-1 border border-[#2F2D1E] text-[#EAEAEA] hover:border-[#EAEAEA] cursor-pointer"
            >
              SHELL
            </button>
          </div>
        </div>

        <div className="relative border-2 border-[#4AF626]/60">
          <canvas
            ref={canvasRef}
            width={GRID_W * CELL}
            height={GRID_H * CELL}
            className="block max-w-full"
          />
          {gameOver && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-3">
              <span className="text-[#FF2A2A] font-bold text-sm">SIGNAL LOST // GAME OVER</span>
              <button
                type="button"
                onClick={startSnake}
                className="btn-tactical border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A]"
              >
                PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => setDirection(0, -1)}
            className="w-10 h-10 border border-[#2F2D1E] text-[#4AF626] flex items-center justify-center"
            aria-label="Up"
          >
            <ArrowUp size={16} />
          </button>
          <div />
          <button
            type="button"
            onClick={() => setDirection(-1, 0)}
            className="w-10 h-10 border border-[#2F2D1E] text-[#4AF626] flex items-center justify-center"
            aria-label="Left"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setDirection(0, 1)}
            className="w-10 h-10 border border-[#2F2D1E] text-[#4AF626] flex items-center justify-center"
            aria-label="Down"
          >
            <ArrowDown size={16} />
          </button>
          <button
            type="button"
            onClick={() => setDirection(1, 0)}
            className="w-10 h-10 border border-[#2F2D1E] text-[#4AF626] flex items-center justify-center"
            aria-label="Right"
          >
            <ArrowRight size={16} />
          </button>
        </div>

        <span className="text-[11px] text-[#8E8E8E]">
          {lang === 'vi'
            ? 'Dùng phím mũi tên / WASD để điều khiển.'
            : 'Use Arrow keys or WASD to steer.'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 bg-[#0B0C08] border border-[#2F2D1E] p-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-[#4AF626]">
          <Terminal size={14} />
          <span>async@kv31:~$</span>
        </div>
        <button
          type="button"
          onClick={startSnake}
          className="px-2.5 py-1 text-xs border border-[#4AF626] text-[#4AF626] hover:bg-[#4AF626] hover:text-[#0A0A0A] flex items-center gap-1.5 cursor-pointer"
        >
          <Play size={12} />
          <span>RUN SNAKE.EXE</span>
        </button>
      </div>

      <div className="h-52 overflow-y-auto bg-[#070805] border border-[#1E2219] p-3 text-xs flex flex-col gap-1">
        {lines.map((line, i) => (
          <div
            key={`${i}-${line}`}
            className={line.startsWith('>') ? 'text-[#D4B450]' : 'text-[#4AF626]'}
          >
            {line}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
        }}
        className="flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="help | snake | level 2 | level 37"
          className="flex-1 bg-[#070805] border border-[#2F2D1E] px-3 py-2 text-xs text-[#EAEAEA] focus:outline-none focus:border-[#4AF626]"
        />
        <button
          type="submit"
          className="px-3 py-2 text-xs border border-[#D4B450] text-[#D4B450] hover:bg-[#D4B450] hover:text-[#0A0A0A] cursor-pointer"
        >
          EXEC
        </button>
      </form>
    </div>
  );
}
