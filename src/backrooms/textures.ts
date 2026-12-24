import * as THREE from 'three';

export interface TextureBundle {
  wallpaper: THREE.CanvasTexture;
  wallpaperBump: THREE.CanvasTexture;
  carpet: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  ceiling: THREE.CanvasTexture;
  ceilingBump: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  poolTileBump: THREE.CanvasTexture;
  waterCaustics: THREE.CanvasTexture;
  fluorescent: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  hazardTape: THREE.CanvasTexture;
  disposeAll: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function configureRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawWallpaperCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#c8b257';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(132, 112, 38, 0.28)';
  ctx.lineWidth = 3;
  for (let x = 16; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 456);
    ctx.stroke();

    for (let y = 24; y < 440; y += 48) {
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 12);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 10, y + 12);
      ctx.stroke();
    }
  }

  ctx.fillStyle = 'rgba(65, 55, 22, 0.16)';
  ctx.fillRect(255, 0, 2, 464);

  for (let i = 0; i < 6; i++) {
    const gx = (i * 97 + 40) % 512;
    const grad = ctx.createRadialGradient(gx, 455, 8, gx, 430, 92);
    grad.addColorStop(0, 'rgba(62, 50, 20, 0.48)');
    grad.addColorStop(1, 'rgba(62, 50, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 310, 512, 202);
  }

  ctx.fillStyle = '#4a3e22';
  ctx.fillRect(0, 464, 512, 48);
  ctx.fillStyle = '#322915';
  ctx.fillRect(0, 464, 512, 4);

  return canvas;
}

function drawWallpaperBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = 3;
  for (let x = 16; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 456);
    ctx.stroke();
    for (let y = 24; y < 440; y += 48) {
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 12);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 10, y + 12);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#525252';
  ctx.fillRect(255, 0, 2, 464);
  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(0, 464, 512, 48);
  return canvas;
}

function drawCarpetCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#877239';
  ctx.fillRect(0, 0, 256, 256);

  const img = ctx.getImageData(0, 0, 256, 256);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const jitter = (Math.random() - 0.5) * 30;
    data[i] = Math.max(0, Math.min(255, data[i] + jitter));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + jitter * 0.9));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + jitter * 0.6));
  }
  ctx.putImageData(img, 0, 0);

  const spots = [
    [64, 80, 48],
    [190, 175, 56],
    [125, 215, 36],
  ];
  for (const [sx, sy, sr] of spots) {
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
    g.addColorStop(0, 'rgba(50, 40, 16, 0.38)');
    g.addColorStop(1, 'rgba(50, 40, 16, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  return canvas;
}

function drawCarpetBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const img = ctx.getImageData(0, 0, 256, 256);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 100 + Math.floor(Math.random() * 55);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function drawCeilingCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#b4a874';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(70, 62, 34, 0.16)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.strokeStyle = '#685f3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  return canvas;
}

function drawCeilingBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#484848';
  ctx.lineWidth = 6;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  return canvas;
}

function drawConcreteCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#474c4f';
  ctx.fillRect(0, 0, 256, 256);

  const img = ctx.getImageData(0, 0, 256, 256);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 24;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  // Grime streaks & panel seams
  ctx.fillStyle = 'rgba(20, 22, 23, 0.35)';
  ctx.fillRect(0, 226, 256, 30);
  ctx.strokeStyle = 'rgba(25, 28, 30, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);

  return canvas;
}

function drawConcreteBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const img = ctx.getImageData(0, 0, 256, 256);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 90 + Math.floor(Math.random() * 75);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function drawPoolTileCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e7f4f5';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#a7c6cc';
  ctx.lineWidth = 4;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(130, 210, 224, 0.14)';
  ctx.fillRect(68, 68, 56, 56);
  ctx.fillRect(196, 132, 56, 56);
  return canvas;
}

function drawPoolTileBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#bcbcbc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#484848';
  ctx.lineWidth = 5;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  return canvas;
}

function drawWaterCausticsCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#33bfd0';
  ctx.fillRect(0, 0, 256, 256);

  const cells = [
    [36, 44, 42],
    [118, 28, 48],
    [206, 58, 38],
    [72, 134, 52],
    [168, 122, 46],
    [228, 198, 44],
    [42, 212, 46],
    [142, 216, 40],
  ];
  for (const [cx, cy, r] of cells) {
    const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
    g.addColorStop(0, 'rgba(38, 170, 190, 0.15)');
    g.addColorStop(0.68, 'rgba(185, 250, 255, 0.55)');
    g.addColorStop(1, 'rgba(51, 191, 208, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

function drawFluorescentCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 128);

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#fff9d6');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#f4e7a8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(180, 165, 110, 0.45)';
  ctx.lineWidth = 3;
  for (let y = 24; y < 128; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5c5338';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  return canvas;
}

function drawExitSignCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#0d1a10';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#4AF626';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);

  ctx.fillStyle = '#4AF626';
  ctx.font = 'bold 64px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 128, 66);

  return canvas;
}

function drawHazardTapeCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#d4a628';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#141410';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x - 16, 64);
    ctx.lineTo(x - 40, 64);
    ctx.closePath();
    ctx.fill();
  }
  return canvas;
}

export function createPortalTexture(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 384);
  const grad = ctx.createRadialGradient(128, 192, 16, 128, 192, 190);
  grad.addColorStop(0, accentHex);
  grad.addColorStop(0.45, '#121818');
  grad.addColorStop(1, '#050606');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 364);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 14), 128, 178);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(subtitle.slice(0, 22), 128, 214);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTapeLabelTexture(tapeId: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#181816';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#e5dac0';
  ctx.fillRect(16, 16, 224, 52);
  ctx.fillStyle = '#FFB000';
  ctx.fillRect(16, 62, 224, 6);

  ctx.fillStyle = '#111111';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`A-SYNC ${tapeId.toUpperCase()}`, 26, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWayfindingTexture(label: string, arrow: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#cbb65d';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#2d2816';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = '#1f1c0f';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('A-SYNC // KV31', 30, 56);

  ctx.font = 'bold 46px monospace';
  ctx.fillText(`${arrow} ${label}`.slice(0, 20), 30, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTerminalPlaqueTexture(
  eyebrow: string,
  title: string,
  lines: readonly string[],
  accentHex: string = '#D4B450'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);

  ctx.fillStyle = '#0d0e0a';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 16px monospace';
  ctx.fillText(eyebrow.slice(0, 46), 24, 40);

  ctx.fillStyle = '#EAEAEA';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(title.slice(0, 32), 24, 78);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(24, 94, 464, 2);

  ctx.fillStyle = '#B9C0B5';
  ctx.font = '15px monospace';
  lines.slice(0, 6).forEach((line, idx) => {
    ctx.fillText(line.slice(0, 52), 24, 128 + idx * 28);
  });

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('[E / CLICK] INSPECT TERMINAL', 24, 294);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function drawRetroTvScreen(
  canvas: HTMLCanvasElement,
  channel: string,
  title: string,
  artist: string,
  isPlaying: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#07100c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = isPlaying ? 'rgba(74, 246, 38, 0.08)' : 'rgba(255, 176, 0, 0.07)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  ctx.strokeStyle = isPlaying ? '#4AF626' : '#FFB000';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = isPlaying ? '#4AF626' : '#FFB000';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`${channel} // ${isPlaying ? 'PLAYING' : 'STANDBY'}`, 24, 44);

  ctx.fillStyle = '#EAEAEA';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(title.slice(0, 26), 24, 96);

  ctx.fillStyle = '#D4B450';
  ctx.font = '18px monospace';
  ctx.fillText(artist.slice(0, 32), 24, 130);

  const barCount = 18;
  for (let i = 0; i < barCount; i++) {
    const h = isPlaying ? 14 + ((i * 19 + 11) % 34) : 6;
    ctx.fillStyle = isPlaying ? '#4AF626' : '#5e4b22';
    ctx.fillRect(24 + i * 24, 204 - h, 14, h);
  }

  ctx.fillStyle = '#9ea69c';
  ctx.font = '15px monospace';
  ctx.fillText('[E / CLICK] TUNE RETRO CRT TV', 24, 232);
}

export function createRetroTvScreenTexture(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const [canvas] = makeCanvas(512, 256);
  drawRetroTvScreen(canvas, 'CH 01', 'HANDPRINT', 'Kane Parsons', false);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { canvas, texture };
}

export function applyBoxWorldUvs(geo: THREE.BoxGeometry, metersPerRepeat: number): THREE.BoxGeometry {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  if (!pos || !norm || !uv) return geo;

  const inv = 1 / Math.max(0.05, metersPerRepeat);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, x * inv, z * inv);
    } else if (nx > 0.5) {
      uv.setXY(i, z * inv, y * inv);
    } else {
      uv.setXY(i, x * inv, y * inv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function createBackroomsTextures(): TextureBundle {
  const tracked: THREE.Texture[] = [];

  const wallpaper = configureRepeatTexture(drawWallpaperCanvas(), 1, 1, true);
  const wallpaperBump = configureRepeatTexture(drawWallpaperBumpCanvas(), 1, 1, false);
  const carpet = configureRepeatTexture(drawCarpetCanvas(), 24, 20, true);
  const carpetBump = configureRepeatTexture(drawCarpetBumpCanvas(), 24, 20, false);
  const ceiling = configureRepeatTexture(drawCeilingCanvas(), 18, 15, true);
  const ceilingBump = configureRepeatTexture(drawCeilingBumpCanvas(), 18, 15, false);
  const concrete = configureRepeatTexture(drawConcreteCanvas(), 2, 2, true);
  const concreteBump = configureRepeatTexture(drawConcreteBumpCanvas(), 2, 2, false);
  const poolTile = configureRepeatTexture(drawPoolTileCanvas(), 1, 1, true);
  const poolTileBump = configureRepeatTexture(drawPoolTileBumpCanvas(), 1, 1, false);
  const waterCaustics = configureRepeatTexture(drawWaterCausticsCanvas(), 6, 6, true);
  const fluorescent = configureRepeatTexture(drawFluorescentCanvas(), 1, 1, true);
  const exitSign = configureRepeatTexture(drawExitSignCanvas(), 1, 1, true);
  const hazardTape = configureRepeatTexture(drawHazardTapeCanvas(), 3, 1, true);

  tracked.push(
    wallpaper,
    wallpaperBump,
    carpet,
    carpetBump,
    ceiling,
    ceilingBump,
    concrete,
    concreteBump,
    poolTile,
    poolTileBump,
    waterCaustics,
    fluorescent,
    exitSign,
    hazardTape
  );

  return {
    wallpaper,
    wallpaperBump,
    carpet,
    carpetBump,
    ceiling,
    ceilingBump,
    concrete,
    concreteBump,
    poolTile,
    poolTileBump,
    waterCaustics,
    fluorescent,
    exitSign,
    hazardTape,
    disposeAll: () => {
      for (const tex of tracked) {
        tex.dispose();
      }
      tracked.length = 0;
    },
  };
}
