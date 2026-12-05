import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createMotherboardPcbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  // Deep matte obsidian-slate PCB substrate
  ctx.fillStyle = '#0f1623';
  ctx.fillRect(0, 0, 512, 512);

  // Fine fiberglass weave texture
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Etched copper-cyan bus traces
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const startX = 110 + i * 7;
    ctx.beginPath();
    ctx.moveTo(startX, 95);
    ctx.lineTo(startX, 220 + (i % 5) * 14);
    ctx.lineTo(startX + 45, 265 + (i % 5) * 14);
    ctx.lineTo(startX + 45, 430);
    ctx.stroke();
  }

  // Memory channel parallel traces
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.26)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const y = 100 + i * 9;
    ctx.beginPath();
    ctx.moveTo(230, y);
    ctx.lineTo(315, y);
    ctx.lineTo(332, y + 12);
    ctx.lineTo(420, y + 12);
    ctx.stroke();
  }

  // Solder pads & mounting hole rings
  const pads = [
    [24, 24],
    [256, 24],
    [488, 24],
    [24, 256],
    [256, 256],
    [488, 256],
    [24, 488],
    [256, 488],
    [488, 488],
  ];
  for (const [x, y] of pads) {
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#090d16';
    ctx.fill();
  }

  // Subtle silkscreen markings
  ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('TECHNOVA ATX-Z790', 38, 466);
  ctx.font = '11px monospace';
  ctx.fillText('PCIe 5.0 x16  ·  DDR5 DUAL-CH', 38, 484);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCpuIhsTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.5, '#94a3b8');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed metal lines
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  for (let y = 0; y < 256; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Laser-etched markings
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TECHNOVA', 128, 102);
  ctx.font = 'bold 17px monospace';
  ctx.fillText('CORE i7-LAB', 128, 134);
  ctx.font = '13px monospace';
  ctx.fillText('5.20 GHz · LGA1700', 128, 164);

  // Golden pin-1 orientation triangle
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(16, 240);
  ctx.lineTo(44, 240);
  ctx.lineTo(16, 212);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPsuLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 232);

  // Accent bar
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(28, 32, 8, 190);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('TN-750G', 56, 98);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('80 PLUS GOLD · MODULAR', 56, 138);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText('+12V 62.5A  |  +5V 20A  |  +3.3V 20A', 56, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWorkbenchGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
