import { useRef, useEffect } from 'react';

interface LetterGlitchProps {
  glitchColors?: string[];
  glitchSpeed?: number;
  centerVignette?: boolean;
  outerVignette?: boolean;
  smooth?: boolean;
  className?: string;
}

export default function LetterGlitch({
  glitchColors = ['#0ea5e9', '#0284c7', '#38bdf8', '#1e293b'],
  glitchSpeed = 50,
  outerVignette = true,
  className = '',
}: LetterGlitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars = '0123456789ABCDEFHIJKLMNOPQRSTUVWXYZ<>/{}[]#$@!%&*';
    const fontSize = 16;
    let columns = 0;
    let rows = 0;
    let grid: Array<{ char: string; color: string; opacity: number }> = [];
    let mouse = { x: -1000, y: -1000 };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = Math.floor(canvas.width / fontSize);
      rows = Math.floor(canvas.height / fontSize);
      grid = [];

      for (let i = 0; i < columns * rows; i++) {
        grid.push({
          char: chars[Math.floor(Math.random() * chars.length)],
          color: glitchColors[Math.floor(Math.random() * glitchColors.length)],
          opacity: Math.random() * 0.12 + 0.03,
        });
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e: MouseEvent) => {
      mouse = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('mousemove', handleMouseMove);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouseRadius = 150;
    const mouseRadiusSq = mouseRadius * mouseRadius;

    let lastGlitchTime = 0;
    let animId = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
          const item = grid[r * columns + c];
          if (!item) continue;

          const x = c * fontSize;
          const y = r * fontSize;
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const distSq = dx * dx + dy * dy;

          let opacity = item.opacity;
          let color = item.color;

          if (!reducedMotion && distSq < mouseRadiusSq) {
            const factor = 1 - Math.sqrt(distSq) / mouseRadius;
            opacity = Math.min(0.7, opacity + factor * 0.5);
            color = '#4AF626';
            if (Math.random() < 0.2) {
              item.char = chars[Math.floor(Math.random() * chars.length)];
            }
          }

          ctx.fillStyle = color;
          ctx.globalAlpha = opacity;
          ctx.fillText(item.char, x, y + fontSize);
        }
      }
    };

    const render = (time: number) => {
      if (time - lastGlitchTime > glitchSpeed) {
        lastGlitchTime = time;
        const count = Math.floor(grid.length * 0.05);
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * grid.length);
          if (grid[idx]) {
            grid[idx].char = chars[Math.floor(Math.random() * chars.length)];
            grid[idx].color = glitchColors[Math.floor(Math.random() * glitchColors.length)];
          }
        }
      }

      drawFrame();
      animId = requestAnimationFrame(render);
    };

    if (reducedMotion) {
      drawFrame();
    } else {
      animId = requestAnimationFrame(render);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [glitchColors, glitchSpeed]);

  return (
    <div className={`fixed inset-0 pointer-events-none z-0 ${className}`}>
      <canvas ref={canvasRef} className="w-full h-full block" />
      {outerVignette && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,#050505_95%)]" />
      )}
    </div>
  );
}
