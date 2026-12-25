// The camcorder's own lettering, 5 x 7 dots per character, stored as columns.
export const FONT: Record<string, number[]> = {
  0: [62, 81, 73, 69, 62], 1: [0, 66, 127, 64, 0], 2: [114, 73, 73, 73, 70], 3: [33, 65, 73, 77, 51], 4: [24, 20, 18, 127, 16],
  5: [39, 69, 69, 69, 57], 6: [60, 74, 73, 73, 49], 7: [65, 33, 17, 9, 7], 8: [54, 73, 73, 73, 54], 9: [70, 73, 73, 41, 30],
  '.': [0, 0, 96, 96, 0], ':': [0, 0, 54, 54, 0],
  M: [127, 2, 28, 2, 127], e: [56, 84, 84, 84, 24], f: [8, 126, 9, 1, 2], h: [127, 8, 4, 4, 120], i: [0, 68, 125, 64, 0], m: [124, 4, 24, 4, 120],
  o: [56, 68, 68, 68, 56], r: [124, 8, 4, 4, 8], s: [72, 84, 84, 84, 32], t: [4, 63, 68, 64, 32], v: [28, 32, 64, 32, 28], y: [12, 80, 80, 80, 60],
};
/** Room for a title, the date and the time. */
export const STAMP = { width: 220, height: 64 };

export function drawStamp(g: CanvasRenderingContext2D, lines: readonly string[]): void {
  g.clearRect(0, 0, STAMP.width, STAMP.height);
  lines.forEach((line, row) => {
    for (const [colour, shift] of [['rgba(0, 0, 0, 0.75)', 1], ['#f4f3ea', 0]] as const) {
      g.fillStyle = colour;
      [...line].forEach((ch, i) =>
        FONT[ch]?.forEach((bits, x) => {
          for (let y = 0; y < 7; y++) if (bits & (1 << y)) g.fillRect((i * 6 + x) * 2 + shift + 2, (row * 10 + y) * 2 + shift + 2, 2, 2);
        })
      );
    }
  });
}
