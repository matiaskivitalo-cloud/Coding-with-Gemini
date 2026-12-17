import * as THREE from 'three';

export type AnatomyTextureKind =
  | 'muscle'
  | 'bone'
  | 'brain'
  | 'lung'
  | 'organ'
  | 'tendon'
  | 'intestine';

export interface AnatomyTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  bumpScale: number;
}

const cache = new Map<AnatomyTextureKind, AnatomyTextureSet>();

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates zero-dependency local PBR diffuse + bump textures for realistic
 * anatomical tissues (striated skeletal muscle, cortical bone, cerebral gyri,
 * spongy pulmonary parenchyma, wet viscera, and fibrous white tendons).
 */
export function getAnatomyTextures(kind: AnatomyTextureKind): AnatomyTextureSet {
  const existing = cache.get(kind);
  if (existing) return existing;

  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  if (kind === 'muscle') {
    // Rich striated myofibril bundles with subtle silvery perimysium & tendon fade at ends
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#d8c5be'); // tendinous origin sheen
    grad.addColorStop(0.11, '#a83c36');
    grad.addColorStop(0.5, '#ba463f');
    grad.addColorStop(0.89, '#a43832');
    grad.addColorStop(1.0, '#d9c8c2'); // tendinous insertion sheen
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Parallel fascicle striations
    for (let x = 0; x < size; x += 2) {
      const wave = Math.sin((x / size) * Math.PI * 18) * 0.5 + 0.5;
      const alpha = 0.08 + wave * 0.16;
      const isHighlight = x % 6 === 0;
      ctx.strokeStyle = isHighlight
        ? `rgba(245, 200, 190, ${alpha * 0.85})`
        : `rgba(74, 18, 16, ${alpha})`;
      ctx.lineWidth = isHighlight ? 1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= size; y += 32) {
        const wobble = Math.sin((y / size) * Math.PI * 2 + x * 0.12) * 1.4;
        ctx.lineTo(x + wobble, y);
      }
      ctx.stroke();

      const shade = Math.round(95 + wave * 90);
      bCtx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, size);
      bCtx.stroke();
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 2, 1, true),
      bumpMap: finalizeTexture(cBump, 2, 1, false),
      bumpScale: 0.018,
    };
    cache.set(kind, set);
    return set;
  }

  if (kind === 'bone') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ebe3d0');
    grad.addColorStop(0.5, '#dfd4bc');
    grad.addColorStop(1, '#d3c5aa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Subtle organic periosteal grain & nutrient pores
    for (let i = 0; i < 650; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      const r = 1 + (i % 4);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.14)' : 'rgba(130,112,86,0.12)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.7, r * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      const v = i % 2 === 0 ? 155 : 108;
      bCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      bCtx.beginPath();
      bCtx.ellipse(x, y, r * 0.8, r * 2.2, 0, 0, Math.PI * 2);
      bCtx.fill();
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 2, 2, true),
      bumpMap: finalizeTexture(cBump, 2, 2, false),
      bumpScale: 0.008,
    };
    cache.set(kind, set);
    return set;
  }

  if (kind === 'brain') {
    ctx.fillStyle = '#dfaba0';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#d0d0d0';
    bCtx.fillRect(0, 0, size, size);

    // Convoluted cerebral sulci & gyri folds
    for (let row = 0; row < 12; row++) {
      const baseY = (row + 0.5) * (size / 12);
      ctx.beginPath();
      bCtx.beginPath();
      for (let x = 0; x <= size; x += 6) {
        const y =
          baseY +
          Math.sin(x * 0.08 + row * 1.7) * 9 +
          Math.cos(x * 0.17 - row * 0.9) * 4.5;
        if (x === 0) {
          ctx.moveTo(x, y);
          bCtx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          bCtx.lineTo(x, y);
        }
      }
      // Deep sulcus shadow + tiny pial vessel tint
      ctx.strokeStyle = 'rgba(110, 48, 44, 0.65)';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 224, 214, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 2, 2, true),
      bumpMap: finalizeTexture(cBump, 2, 2, false),
      bumpScale: 0.028,
    };
    cache.set(kind, set);
    return set;
  }

  if (kind === 'lung') {
    ctx.fillStyle = '#de8f9f';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, size, size);

    // Polygonal secondary pulmonary lobule mottling
    for (let i = 0; i < 160; i++) {
      const x = (i * 59) % size;
      const y = (i * 97) % size;
      const r = 8 + (i % 10);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 186, 198, 0.25)' : 'rgba(154, 84, 104, 0.16)';
      ctx.strokeStyle = 'rgba(98, 56, 72, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      bCtx.strokeStyle = '#606060';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.stroke();
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 2, 2, true),
      bumpMap: finalizeTexture(cBump, 2, 2, false),
      bumpScale: 0.012,
    };
    cache.set(kind, set);
    return set;
  }

  if (kind === 'intestine') {
    ctx.fillStyle = '#d48774';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#9a9a9a';
    bCtx.fillRect(0, 0, size, size);

    // Periodic haustra & mucosal folds
    for (let y = 0; y < size; y += 16) {
      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, 'rgba(105, 42, 34, 0.35)');
      g.addColorStop(0.5, 'rgba(248, 198, 182, 0.22)');
      g.addColorStop(1, 'rgba(105, 42, 34, 0.35)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, size, 16);

      const bg = bCtx.createLinearGradient(0, y, 0, y + 16);
      bg.addColorStop(0, '#484848');
      bg.addColorStop(0.5, '#e2e2e2');
      bg.addColorStop(1, '#484848');
      bCtx.fillStyle = bg;
      bCtx.fillRect(0, y, size, 16);
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 1, 8, true),
      bumpMap: finalizeTexture(cBump, 1, 8, false),
      bumpScale: 0.022,
    };
    cache.set(kind, set);
    return set;
  }

  if (kind === 'tendon') {
    ctx.fillStyle = '#e7e1d6';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 3) {
      ctx.strokeStyle = x % 6 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(160,150,138,0.22)';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();

      bCtx.strokeStyle = x % 6 === 0 ? '#bcbcbc' : '#6e6e6e';
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, size);
      bCtx.stroke();
    }

    const set: AnatomyTextureSet = {
      map: finalizeTexture(cColor, 2, 1, true),
      bumpMap: finalizeTexture(cBump, 2, 1, false),
      bumpScale: 0.009,
    };
    cache.set(kind, set);
    return set;
  }

  // Generic wet visceral organ surface (heart, liver, kidney, stomach, spleen)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#858585';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = (i * 67) % size;
    const y = (i * 113) % size;
    const r = 6 + (i % 14);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,240,0.08)' : 'rgba(60,20,18,0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(160,160,160,0.25)' : 'rgba(100,100,100,0.25)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const set: AnatomyTextureSet = {
    map: finalizeTexture(cColor, 2, 2, true),
    bumpMap: finalizeTexture(cBump, 2, 2, false),
    bumpScale: 0.01,
  };
  cache.set(kind, set);
  return set;
}
