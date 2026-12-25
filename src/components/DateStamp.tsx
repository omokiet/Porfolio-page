import { useEffect, useRef } from 'react';
import { drawStamp } from '../backrooms/stamp';
import { yearAt } from '../backrooms/walk';

const two = (n: number) => String(n).padStart(2, '0');

/** The camcorder's date. It runs back on the way down: today, then the year university began, then the year of the floor. */
export default function DateStamp() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const pen = canvas.getContext('2d')!;
    const now = new Date();
    const update = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const floor = document.getElementById('contact')!.offsetTop - window.innerHeight;
      const year = yearAt(window.scrollY / end, [[0, now.getFullYear()], [floor / end, 2023], [1, 2007]]);
      const date = `${two(now.getDate())}.${two(now.getMonth() + 1)}.${year}`;
      if (date !== canvas.dataset.date) {
        canvas.dataset.date = date;
        drawStamp(pen, [date]);
      }
      const { top, bottom } = canvas.getBoundingClientRect();
      canvas.toggleAttribute('data-clear', [...document.querySelectorAll('[data-stamp]')].some((place) => {
        const r = place.getBoundingClientRect();
        return r.top <= top && r.bottom >= bottom;
      }));
    };
    update();
    const off = new AbortController();
    for (const type of ['scroll', 'resize']) window.addEventListener(type, update, { passive: true, signal: off.signal });
    return () => off.abort();
  }, []);

  return <canvas ref={ref} width={124} height={18} aria-hidden="true" className="stamp" />;
}
