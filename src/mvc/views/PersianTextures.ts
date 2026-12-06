import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-precision vector SVG of the classical Persepolis Faravahar relief,
 * styled in antique gold-amber wood inlay with deep burnt pyrography outlines
 * so every feather and detail stands out sharply on burnt-brown walnut wood.
 */
function buildFaravaharSvg(): string {
  const wingFeathers = (dir: 1 | -1) => {
    const parts: string[] = [];
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = 32 + t * 188;
      const topY = -20 - t * 14;
      const r1Len = 17 - t * 3;
      const r2Len = 19 - t * 5;
      const r3Len = 22 - t * 9;

      parts.push(
        `<path d="M ${x.toFixed(1)} ${topY.toFixed(1)} L ${(x + 4).toFixed(1)} ${(topY + r1Len).toFixed(1)} A 4 4 0 0 1 ${(x - 4).toFixed(1)} ${(topY + r1Len).toFixed(1)} Z" fill="#b48344" stroke="#130803" stroke-width="1.3"/>`
      );
      const y2 = topY + r1Len - 2;
      parts.push(
        `<path d="M ${(x + 3).toFixed(1)} ${y2.toFixed(1)} L ${(x + 7).toFixed(1)} ${(y2 + r2Len).toFixed(1)} A 4 4 0 0 1 ${(x - 1).toFixed(1)} ${(y2 + r2Len).toFixed(1)} Z" fill="#9a6c34" stroke="#130803" stroke-width="1.3"/>`
      );
      const y3 = y2 + r2Len - 2;
      parts.push(
        `<path d="M ${(x + 6).toFixed(1)} ${y3.toFixed(1)} L ${(x + 10).toFixed(1)} ${(y3 + r3Len).toFixed(1)} A 4.2 4.2 0 0 1 ${(x + 1.5).toFixed(1)} ${(y3 + r3Len).toFixed(1)} Z" fill="#c79754" stroke="#130803" stroke-width="1.3"/>`
      );
    }

    const wingOutline = `
      <path d="M 24 -18 Q 130 -24 232 -36 Q 226 -14 212 0 Q 130 22 26 24 Z" fill="none" stroke="#130803" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M 26 -15 Q 130 -21 228 -32" fill="none" stroke="#e4bc7d" stroke-opacity="0.85" stroke-width="1.8"/>
    `;

    const scroll = `
      <path d="M 18 22 C 36 52, 66 78, 98 68 C 118 62, 122 42, 108 36 C 98 32, 92 42, 99 48"
        fill="none" stroke="#130803" stroke-width="9.5" stroke-linecap="round"/>
      <path d="M 18 22 C 36 52, 66 78, 98 68 C 118 62, 122 42, 108 36 C 98 32, 92 42, 99 48"
        fill="none" stroke="#b98746" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M 19 22 C 37 51, 66 76, 97 66 C 115 60, 118 44, 107 38"
        fill="none" stroke="#ecd09c" stroke-opacity="0.7" stroke-width="1.4" stroke-linecap="round"/>
    `;

    return `<g transform="scale(${dir}, 1)">${parts.join('')}${wingOutline}${scroll}</g>`;
  };

  const tailFeathers: string[] = [];
  for (let i = -4; i <= 4; i++) {
    const angle = i * 5.2;
    tailFeathers.push(
      `<g transform="rotate(${angle})">
        <path d="M -3.8 28 L -5.4 92 A 5.4 5.4 0 0 0 5.4 92 L 3.8 28 Z" fill="#b48344" stroke="#130803" stroke-width="1.4"/>
        <line x1="0" y1="32" x2="0" y2="90" stroke="#130803" stroke-opacity="0.65" stroke-width="1.1"/>
      </g>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-250 -120 500 230" width="500" height="230">
    <g transform="translate(0, 4)">${tailFeathers.join('')}</g>

    ${wingFeathers(1)}
    ${wingFeathers(-1)}

    <!-- Central Ring of Covenant -->
    <circle cx="0" cy="4" r="32" fill="#9e6f35" stroke="#130803" stroke-width="5.5"/>
    <circle cx="0" cy="4" r="26.5" fill="none" stroke="#ecd09c" stroke-opacity="0.75" stroke-width="1.8"/>
    <circle cx="0" cy="4" r="21" fill="#462512" stroke="#130803" stroke-width="4.5"/>

    <!-- Royal Persepolis Figure in Classical Profile -->
    <g>
      <path d="M -15 -14 L -12 -52 L 13 -52 L 15 -14 Z" fill="#b48344" stroke="#130803" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="-6" y1="-48" x2="-7" y2="-16" stroke="#130803" stroke-opacity="0.65" stroke-width="1.4"/>
      <line x1="0" y1="-50" x2="0" y2="-16" stroke="#130803" stroke-opacity="0.65" stroke-width="1.4"/>
      <line x1="6" y1="-48" x2="7" y2="-16" stroke="#130803" stroke-opacity="0.65" stroke-width="1.4"/>

      <!-- Rear arm holding small Ring of Covenant -->
      <path d="M -11 -44 L -29 -39 L -35 -48" fill="none" stroke="#130803" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M -11 -44 L -29 -39 L -35 -48" fill="none" stroke="#c59452" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="-39" cy="-54" r="7.5" fill="none" stroke="#130803" stroke-width="4.5"/>
      <circle cx="-39" cy="-54" r="7.5" fill="none" stroke="#ecd09c" stroke-width="1.8"/>

      <!-- Forward arm raised in blessing -->
      <path d="M 11 -44 L 28 -44 L 38 -62" fill="none" stroke="#130803" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 11 -44 L 28 -44 L 38 -62" fill="none" stroke="#c59452" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 36 -61 L 43 -69" stroke="#c59452" stroke-width="3.6" stroke-linecap="round"/>

      <!-- Neck, Hair Bun & Profile Head -->
      <path d="M -14 -60 C -19 -60 -20 -51 -12 -50" fill="#7c5124" stroke="#130803" stroke-width="2.2"/>
      <path d="M -10 -70 L 8 -70 L 14 -60 L 9 -58 L 9 -52 L -10 -52 Z" fill="#c79754" stroke="#130803" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M 1 -55 L 11 -55 L 8 -40 L -2 -44 Z" fill="#3a1e0d" stroke="#130803" stroke-width="2" stroke-linejoin="round"/>

      <!-- Fluted Cylindrical Achaemenid Crown -->
      <path d="M -12 -70 L -14 -92 L 12 -92 L 10 -70 Z" fill="#b48344" stroke="#130803" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="-8" y1="-90" x2="-7" y2="-72" stroke="#130803" stroke-opacity="0.7" stroke-width="1.4"/>
      <line x1="-2" y1="-90" x2="-2" y2="-72" stroke="#130803" stroke-opacity="0.7" stroke-width="1.4"/>
      <line x1="4" y1="-90" x2="3" y2="-72" stroke="#130803" stroke-opacity="0.7" stroke-width="1.4"/>
      <line x1="-14" y1="-72" x2="11" y2="-72" stroke="#ecd09c" stroke-opacity="0.8" stroke-width="1.8"/>
    </g>
  </svg>`;
}

export function createWalnutTexture(
  tone: 'dark' | 'honey',
  anisotropy = 4
): THREE.CanvasTexture {
  const size = tone === 'honey' ? 2048 : 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (tone === 'honey') {
    // Burnt dark walnut wood playing bed (قهوه‌ای سوخته)
    const bedGrad = ctx.createLinearGradient(0, 0, size, size);
    bedGrad.addColorStop(0, '#4c2915');
    bedGrad.addColorStop(0.5, '#422311');
    bedGrad.addColorStop(1, '#361c0d');
    ctx.fillStyle = bedGrad;
    ctx.fillRect(0, 0, size, size);

    // Rich organic dark-walnut wood grain running vertically
    const grainCount = 420;
    for (let i = 0; i < grainCount; i++) {
      const x = (i / grainCount) * size;
      const wave = Math.sin(i * 0.09) * 26 + Math.cos(i * 0.03) * 18;
      ctx.strokeStyle =
        i % 4 === 0
          ? 'rgba(18, 8, 3, 0.36)'
          : i % 4 === 1
            ? 'rgba(116, 68, 34, 0.16)'
            : 'rgba(28, 13, 6, 0.24)';
      ctx.lineWidth = 1.4 + (i % 5) * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + wave, size * 0.35, x - wave, size * 0.65, x + ((i % 7) - 3) * 2, size);
      ctx.stroke();
    }

    const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.15, size / 2, size / 2, size * 0.72);
    vig.addColorStop(0, 'rgba(155, 96, 48, 0.07)');
    vig.addColorStop(1, 'rgba(14, 6, 2, 0.35)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(14, 6, 2, 0.4)';
    ctx.fillRect(size / 2 - 14, 0, 28, size);

    const tex = finalizeColorTexture(canvas, anisotropy);

    // Exact Persepolis Faravahar on both burnt-brown wooden halves
    const svgImg = new Image();
    svgImg.onload = () => {
      const drawW = 860;
      const drawH = 396;
      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.translate(size * 0.255, size * 0.5);
      ctx.drawImage(svgImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.translate(size * 0.745, size * 0.5);
      ctx.scale(-1, 1);
      ctx.drawImage(svgImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      tex.needsUpdate = true;
    };
    svgImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildFaravaharSvg())}`;

    return tex;
  }

  // Deep burnt espresso walnut outer frame & center bar (قهوه‌ای سوخته تیره)
  ctx.fillStyle = '#241208';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const y = (i / 220) * size;
    const wave = Math.sin(i * 0.12) * 14 + Math.cos(i * 0.04) * 9;
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(10, 4, 1, 0.55)' : 'rgba(72, 38, 18, 0.28)';
    ctx.lineWidth = 1.2 + (i % 4) * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave, size, y + (i % 5) - 2);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(size / 2, size / 2, 60, size / 2, size / 2, size * 0.7);
  grad.addColorStop(0, 'rgba(130, 76, 36, 0.06)');
  grad.addColorStop(1, 'rgba(8, 3, 1, 0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return finalizeColorTexture(canvas, anisotropy);
}

/**
 * Burnt-brown wood marquetry triangular points:
 * Deep charred ebony-brown (#180b05) alternating with warm roasted walnut (#7d4c28).
 */
export function createPointInlayTexture(
  variant: 'dark' | 'ivory',
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (variant === 'dark') {
    grad.addColorStop(0, '#140904');
    grad.addColorStop(0.55, '#1d0e06');
    grad.addColorStop(1, '#100703');
  } else {
    grad.addColorStop(0, '#85532e');
    grad.addColorStop(0.55, '#734423');
    grad.addColorStop(1, '#5d3519');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle =
    variant === 'dark' ? 'rgba(175, 118, 66, 0.06)' : 'rgba(34, 16, 6, 0.14)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * 256;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (i % 2 === 0 ? 5 : -5), 512);
    ctx.stroke();
  }

  ctx.strokeStyle = variant === 'dark' ? '#0b0502' : '#261208';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, 506);
  ctx.lineTo(128, 12);
  ctx.lineTo(250, 506);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = variant === 'dark' ? 'rgba(170, 120, 68, 0.34)' : 'rgba(220, 178, 122, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(18, 496);
  ctx.lineTo(128, 38);
  ctx.lineTo(238, 496);
  ctx.closePath();
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

/**
 * Natural lathe-turned wooden checkers (antique warm oak vs deep burnt espresso walnut).
 */
export function createCheckerTexture(
  isWhite: boolean,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const cx = 128;
  const cy = 128;

  const baseGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 128);
  if (isWhite) {
    baseGrad.addColorStop(0, '#ebd8b3');
    baseGrad.addColorStop(0.62, '#d6b681');
    baseGrad.addColorStop(1, '#b38c54');
  } else {
    baseGrad.addColorStop(0, '#30190c');
    baseGrad.addColorStop(0.62, '#1d0e06');
    baseGrad.addColorStop(1, '#100703');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.strokeStyle = isWhite ? 'rgba(105, 64, 24, 0.12)' : 'rgba(8, 3, 1, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 6, 170, y - 6, 256, y);
    ctx.stroke();
  }

  for (let r = 20; r <= 116; r += 18) {
    ctx.strokeStyle = isWhite ? 'rgba(112, 70, 28, 0.24)' : 'rgba(196, 148, 86, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/**
 * Applies a fast 3x3 unsharp-mask sharpen pass on an upscaled canvas so the
 * user-attached Persian carpet image renders razor-sharp without JPEG softness.
 */
function createSharpenedCanvasFromImage(img: HTMLImageElement): HTMLCanvasElement {
  const targetW = img.naturalWidth * 2;
  const targetH = img.naturalHeight * 2;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = targetW;
  srcCanvas.height = targetH;
  const sCtx = srcCanvas.getContext('2d')!;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(img, 0, 0, targetW, targetH);

  const srcData = sCtx.getImageData(0, 0, targetW, targetH);
  const outData = sCtx.createImageData(targetW, targetH);
  const s = srcData.data;
  const d = outData.data;

  const k = 0.45;
  const centerWeight = 1 + 4 * k;

  for (let y = 0; y < targetH; y++) {
    const yUp = Math.max(0, y - 1) * targetW;
    const yMid = y * targetW;
    const yDn = Math.min(targetH - 1, y + 1) * targetW;
    for (let x = 0; x < targetW; x++) {
      const xL = Math.max(0, x - 1);
      const xR = Math.min(targetW - 1, x + 1);
      const idx = (yMid + x) * 4;
      const up = (yUp + x) * 4;
      const dn = (yDn + x) * 4;
      const lt = (yMid + xL) * 4;
      const rt = (yMid + xR) * 4;

      for (let c = 0; c < 3; c++) {
        const val =
          s[idx + c] * centerWeight -
          (s[up + c] + s[dn + c] + s[lt + c] + s[rt + c]) * k;
        d[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
      d[idx + 3] = 255;
    }
  }

  sCtx.putImageData(outData, 0, 0);
  return srcCanvas;
}

let cachedSharpenedCarpetUrl: string | null = null;
let pendingCarpetCallbacks: Array<(url: string) => void> = [];

export function getSharpenedCarpetDataUrl(onReady: (url: string) => void): void {
  if (cachedSharpenedCarpetUrl) {
    onReady(cachedSharpenedCarpetUrl);
    return;
  }
  pendingCarpetCallbacks.push(onReady);
  if (pendingCarpetCallbacks.length > 1) return;

  const img = new Image();
  img.onload = () => {
    try {
      const sharpened = createSharpenedCanvasFromImage(img);
      cachedSharpenedCarpetUrl = sharpened.toDataURL('image/jpeg', 0.94);
    } catch {
      cachedSharpenedCarpetUrl = '/assets/aistudio/images_0a37f486.jpg';
    }
    const cbs = pendingCarpetCallbacks;
    pendingCarpetCallbacks = [];
    cbs.forEach((cb) => cb(cachedSharpenedCarpetUrl!));
  };
  img.src = '/assets/aistudio/images_0a37f486.jpg';
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  grad.addColorStop(0, 'rgba(8, 3, 1, 0.82)');
  grad.addColorStop(0.65, 'rgba(8, 3, 1, 0.48)');
  grad.addColorStop(1, 'rgba(8, 3, 1, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
