import * as THREE from "three";
import { createRng, tileableFbm2D } from "./prng";

export interface MangoTextureSet {
  skinAlbedo: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  skinRoughness: THREE.CanvasTexture;
  pithAlbedo: THREE.CanvasTexture;
  fleshAlbedo: THREE.CanvasTexture;
  fleshBump: THREE.CanvasTexture;
  stemAlbedo: THREE.CanvasTexture;
  leafAlbedo: THREE.CanvasTexture;
  leafBump: THREE.CanvasTexture;
  crystalSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for procedural mango textures.");
  }
  return [canvas, ctx];
}

/** Draw across horizontal U seam so `wrapS = RepeatWrapping` has zero seam line. */
function drawWrapped(
  width: number,
  x: number,
  margin: number,
  drawAtX: (offsetX: number) => void,
): void {
  drawAtX(x);
  if (x < margin) drawAtX(x + width);
  if (x > width - margin) drawAtX(x - width);
}

function buildNoiseLayer(
  width: number,
  height: number,
  scaleX: number,
  scaleY: number,
  seed: number,
  mapPixel: (n: number, u: number, v: number) => [number, number, number, number],
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const data = img.data;
  const periodX = Math.max(1, Math.round(scaleX));

  for (let py = 0; py < height; py++) {
    const v = py / height;
    for (let px = 0; px < width; px++) {
      const u = px / width;
      const n = tileableFbm2D(u * scaleX, v * scaleY, periodX, seed);
      const [r, g, b, a] = mapPixel(n, u, v);
      const idx = (py * width + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function buildMangoTextures(): MangoTextureSet {
  const rng = createRng(19620415);

  // 1. Skin Albedo (512x512): crisp fresh green skin tuned for fast iGPU upload
  const [skinCanvas, skinCtx] = makeCanvas(512, 512);
  const baseGrad = skinCtx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, "#316812");
  baseGrad.addColorStop(0.22, "#468918");
  baseGrad.addColorStop(0.55, "#59a11e");
  baseGrad.addColorStop(0.84, "#6eb528");
  baseGrad.addColorStop(1.0, "#83c434");
  skinCtx.fillStyle = baseGrad;
  skinCtx.fillRect(0, 0, 512, 512);

  const mottleLayer = buildNoiseLayer(128, 128, 8, 8, 401, (n) => {
    const tone = n > 0.5 ? 155 : 42;
    const green = n > 0.5 ? 215 : 108;
    const alpha = Math.round(Math.abs(n - 0.5) * 130);
    return [tone, green, 26, alpha];
  });
  skinCtx.save();
  skinCtx.globalAlpha = 0.38;
  skinCtx.drawImage(mottleLayer, 0, 0, 512, 512);
  skinCtx.restore();

  const blush = skinCtx.createRadialGradient(0, 170, 10, 0, 170, 175);
  blush.addColorStop(0, "rgba(176, 224, 62, 0.38)");
  blush.addColorStop(0.55, "rgba(138, 198, 48, 0.18)");
  blush.addColorStop(1, "rgba(138, 198, 48, 0)");
  skinCtx.fillStyle = blush;
  skinCtx.fillRect(0, 0, 512, 512);
  skinCtx.save();
  skinCtx.translate(512, 0);
  skinCtx.fillStyle = blush;
  skinCtx.fillRect(-512, 0, 512, 512);
  skinCtx.restore();

  const sapGrad = skinCtx.createLinearGradient(0, 0, 0, 28);
  sapGrad.addColorStop(0, "rgba(28, 48, 12, 0.65)");
  sapGrad.addColorStop(0.6, "rgba(44, 78, 18, 0.22)");
  sapGrad.addColorStop(1, "rgba(44, 78, 18, 0)");
  skinCtx.fillStyle = sapGrad;
  skinCtx.fillRect(0, 0, 512, 28);

  for (let i = 0; i < 110; i++) {
    const x = rng() * 512;
    const y = 16 + rng() * 480;
    const rx = 9 + rng() * 26;
    const ry = 5 + rng() * 17;
    const rot = rng() * Math.PI;
    const rCol = Math.round(74 + rng() * 56);
    const gCol = Math.round(145 + rng() * 55);
    const alpha = 0.05 + rng() * 0.09;
    skinCtx.fillStyle = `rgba(${rCol},${gCol},28,${alpha.toFixed(3)})`;
    drawWrapped(512, x, 38, (ox) => {
      skinCtx.beginPath();
      skinCtx.ellipse(ox, y, rx, ry, rot, 0, Math.PI * 2);
      skinCtx.fill();
    });
  }

  for (let i = 0; i < 1200; i++) {
    const x = rng() * 512;
    const y = Math.pow(rng(), 0.88) * 500 + 6;
    const radius = 0.45 + rng() * 0.9;
    const alpha = 0.22 + rng() * 0.42;
    const col = rng() > 0.25 ? "204,236,120" : "234,244,174";
    skinCtx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
    drawWrapped(512, x, 3, (ox) => {
      skinCtx.beginPath();
      skinCtx.arc(ox, y, radius, 0, Math.PI * 2);
      skinCtx.fill();
    });
  }

  // 2. Skin Bump (256x256) & Roughness (256x256)
  const [bumpCanvas, bumpCtx] = makeCanvas(256, 256);
  const bumpNoise = buildNoiseLayer(128, 128, 12, 12, 709, (n) => {
    const v = Math.round(115 + n * 34);
    return [v, v, v, 255];
  });
  bumpCtx.drawImage(bumpNoise, 0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 0.45 + rng() * 0.75;
    const light = rng() > 0.35 ? 178 : 98;
    bumpCtx.fillStyle = `rgba(${light},${light},${light},0.24)`;
    drawWrapped(256, x, 2, (ox) => {
      bumpCtx.beginPath();
      bumpCtx.arc(ox, y, r, 0, Math.PI * 2);
      bumpCtx.fill();
    });
  }

  const [roughCanvas, roughCtx] = makeCanvas(256, 256);
  const roughNoise = buildNoiseLayer(128, 128, 8, 8, 919, (n) => {
    const v = Math.round(72 + n * 48);
    return [v, v, v, 255];
  });
  roughCtx.drawImage(roughNoise, 0, 0, 256, 256);

  // 3. Inner Peel Pith Albedo (256x256)
  const [pithCanvas, pithCtx] = makeCanvas(256, 256);
  const pithGrad = pithCtx.createLinearGradient(0, 0, 0, 256);
  pithGrad.addColorStop(0, "#9ec25d");
  pithGrad.addColorStop(0.5, "#b7d176");
  pithGrad.addColorStop(1, "#c8d87e");
  pithCtx.fillStyle = pithGrad;
  pithCtx.fillRect(0, 0, 256, 256);
  const pithNoise = buildNoiseLayer(64, 64, 6, 10, 1201, (n) => {
    const v = Math.round(170 + n * 35);
    return [v, Math.round(198 + n * 30), Math.round(104 + n * 24), 80];
  });
  pithCtx.drawImage(pithNoise, 0, 0, 256, 256);

  // 4. Raw Flesh Albedo & Bump (256x256)
  const [fleshCanvas, fleshCtx] = makeCanvas(256, 256);
  const fleshGrad = fleshCtx.createLinearGradient(0, 0, 0, 256);
  fleshGrad.addColorStop(0, "#cde06b");
  fleshGrad.addColorStop(0.35, "#e6dc74");
  fleshGrad.addColorStop(0.75, "#ede07e");
  fleshGrad.addColorStop(1, "#d9db6e");
  fleshCtx.fillStyle = fleshGrad;
  fleshCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i++) {
    const x = rng() * 256;
    const alpha = 0.08 + rng() * 0.16;
    const gCol = Math.round(218 + rng() * 32);
    fleshCtx.strokeStyle = `rgba(255,${gCol},138,${alpha.toFixed(3)})`;
    fleshCtx.lineWidth = 0.5 + rng() * 0.9;
    const cx1 = x + (rng() - 0.5) * 14;
    const cx2 = x + (rng() - 0.5) * 14;
    drawWrapped(256, x, 14, (ox) => {
      const dx = ox - x;
      fleshCtx.beginPath();
      fleshCtx.moveTo(ox, 0);
      fleshCtx.bezierCurveTo(cx1 + dx, 85, cx2 + dx, 170, ox + (rng() - 0.5) * 6, 256);
      fleshCtx.stroke();
    });
  }

  const [fleshBumpCanvas, fleshBumpCtx] = makeCanvas(128, 128);
  const fleshBumpNoise = buildNoiseLayer(64, 64, 10, 4, 1543, (n) => {
    const v = Math.round(112 + n * 36);
    return [v, v, v, 255];
  });
  fleshBumpCtx.drawImage(fleshBumpNoise, 0, 0, 128, 128);

  // 5. Woody Stem Bark Albedo (128x128)
  const [stemCanvas, stemCtx] = makeCanvas(128, 128);
  const stemGrad = stemCtx.createLinearGradient(0, 0, 0, 128);
  stemGrad.addColorStop(0, "#4c3b1e");
  stemGrad.addColorStop(0.65, "#3d3b1b");
  stemGrad.addColorStop(1, "#354918");
  stemCtx.fillStyle = stemGrad;
  stemCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 55; i++) {
    const x = rng() * 128;
    stemCtx.strokeStyle = `rgba(34,26,12,${(0.15 + rng() * 0.25).toFixed(2)})`;
    stemCtx.lineWidth = 0.8 + rng() * 1.1;
    stemCtx.beginPath();
    stemCtx.moveTo(x, 0);
    stemCtx.lineTo(x + (rng() - 0.5) * 6, 128);
    stemCtx.stroke();
  }

  // 6. Mango Leaf Albedo & Bump (128x256)
  const [leafCanvas, leafCtx] = makeCanvas(128, 256);
  const leafGrad = leafCtx.createLinearGradient(0, 256, 0, 0);
  leafGrad.addColorStop(0.0, "#1c4d11");
  leafGrad.addColorStop(0.45, "#266818");
  leafGrad.addColorStop(0.85, "#368020");
  leafGrad.addColorStop(1.0, "#469428");
  leafCtx.fillStyle = leafGrad;
  leafCtx.fillRect(0, 0, 128, 256);

  const [leafBumpCanvas, leafBumpCtx] = makeCanvas(128, 256);
  leafBumpCtx.fillStyle = "#808080";
  leafBumpCtx.fillRect(0, 0, 128, 256);

  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 14; k++) {
      const y0 = 230 - k * 14;
      const yEnd = y0 - 22;
      const xEnd = 64 + side * 62;

      leafCtx.strokeStyle = "rgba(182, 224, 128, 0.45)";
      leafCtx.lineWidth = 1.1;
      leafCtx.beginPath();
      leafCtx.moveTo(64, y0);
      leafCtx.quadraticCurveTo(64 + side * 31, y0 - 6, xEnd, yEnd);
      leafCtx.stroke();

      leafBumpCtx.strokeStyle = "rgba(215, 215, 215, 0.55)";
      leafBumpCtx.lineWidth = 1.3;
      leafBumpCtx.beginPath();
      leafBumpCtx.moveTo(64, y0);
      leafBumpCtx.quadraticCurveTo(64 + side * 31, y0 - 6, xEnd, yEnd);
      leafBumpCtx.stroke();
    }
  }

  const midribGrad = leafCtx.createLinearGradient(61, 0, 67, 0);
  midribGrad.addColorStop(0, "rgba(154, 206, 98, 0.15)");
  midribGrad.addColorStop(0.5, "rgba(202, 232, 138, 0.85)");
  midribGrad.addColorStop(1, "rgba(154, 206, 98, 0.15)");
  leafCtx.fillStyle = midribGrad;
  leafCtx.fillRect(61, 6, 6, 248);
  leafBumpCtx.fillStyle = "#d8d8d8";
  leafBumpCtx.fillRect(62, 6, 4, 248);

  // 7. Crystalline Radial Sprite (64x64)
  const [spriteCanvas, spriteCtx] = makeCanvas(64, 64);
  const rad = spriteCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  rad.addColorStop(0, "rgba(255, 255, 255, 1)");
  rad.addColorStop(0.42, "rgba(255, 252, 244, 0.85)");
  rad.addColorStop(0.78, "rgba(255, 248, 232, 0.22)");
  rad.addColorStop(1, "rgba(255, 248, 232, 0)");
  spriteCtx.fillStyle = rad;
  spriteCtx.fillRect(0, 0, 64, 64);

  const toTex = (canvas: HTMLCanvasElement, srgb: boolean, wrapRepeat = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = wrapRepeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  const textures = {
    skinAlbedo: toTex(skinCanvas, true),
    skinBump: toTex(bumpCanvas, false),
    skinRoughness: toTex(roughCanvas, false),
    pithAlbedo: toTex(pithCanvas, true),
    fleshAlbedo: toTex(fleshCanvas, true),
    fleshBump: toTex(fleshBumpCanvas, false),
    stemAlbedo: toTex(stemCanvas, true),
    leafAlbedo: toTex(leafCanvas, true, false),
    leafBump: toTex(leafBumpCanvas, false, false),
    crystalSprite: toTex(spriteCanvas, true, false),
  };

  return {
    ...textures,
    dispose: () => {
      textures.skinAlbedo.dispose();
      textures.skinBump.dispose();
      textures.skinRoughness.dispose();
      textures.pithAlbedo.dispose();
      textures.fleshAlbedo.dispose();
      textures.fleshBump.dispose();
      textures.stemAlbedo.dispose();
      textures.leafAlbedo.dispose();
      textures.leafBump.dispose();
      textures.crystalSprite.dispose();
    },
  };
}

let cachedMangoTextures: MangoTextureSet | null = null;
let mangoTextureRefCount = 0;

/**
 * Acquires a shared ref-counted mango texture pool so `ProceduralMangoRig` and
 * `MangoCutRig` reuse identical GPU textures without duplicating canvas paints.
 */
export function createMangoTextures(): MangoTextureSet {
  if (!cachedMangoTextures) {
    cachedMangoTextures = buildMangoTextures();
  }
  mangoTextureRefCount++;

  let released = false;
  const current = cachedMangoTextures;
  return {
    ...current,
    dispose: () => {
      if (released) return;
      released = true;
      mangoTextureRefCount = Math.max(0, mangoTextureRefCount - 1);
      if (mangoTextureRefCount === 0 && cachedMangoTextures === current) {
        current.dispose();
        cachedMangoTextures = null;
      }
    },
  };
}
