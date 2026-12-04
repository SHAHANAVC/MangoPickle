import * as THREE from "three";
import { createRng, tileableFbm2D } from "./prng";

export interface Phase4TextureSet {
  steelBump: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  handleAlbedo: THREE.CanvasTexture;
  cutFleshAlbedo: THREE.CanvasTexture;
  seedAlbedo: THREE.CanvasTexture;
  jarLabelAlbedo: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for Phase 4 textures.");
  }
  return [canvas, ctx];
}

function buildPhase4Textures(): Phase4TextureSet {
  const rng = createRng(19621123);

  // 1. Brushed Steel (128x128)
  const [steelRoughCanvas, steelRoughCtx] = makeCanvas(128, 128);
  const [steelBumpCanvas, steelBumpCtx] = makeCanvas(128, 128);
  steelRoughCtx.fillStyle = "#3c3c3c";
  steelRoughCtx.fillRect(0, 0, 128, 128);
  steelBumpCtx.fillStyle = "#808080";
  steelBumpCtx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y++) {
    const shade = Math.round(46 + rng() * 34);
    steelRoughCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    steelRoughCtx.fillRect(0, y, 128, 1);
    const bump = Math.round(118 + rng() * 20);
    steelBumpCtx.fillStyle = `rgb(${bump},${bump},${bump})`;
    steelBumpCtx.fillRect(0, y, 128, 1);
  }

  // 2. Dark Walnut Handle (128x128)
  const [handleCanvas, handleCtx] = makeCanvas(128, 128);
  handleCtx.fillStyle = "#2b190f";
  handleCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 65; i++) {
    const y = rng() * 128;
    const tone = Math.round(28 + rng() * 30);
    handleCtx.strokeStyle = `rgba(${tone + 18},${tone},${Math.max(8, tone - 12)},0.45)`;
    handleCtx.lineWidth = 0.8 + rng() * 1.4;
    handleCtx.beginPath();
    handleCtx.moveTo(0, y);
    handleCtx.bezierCurveTo(42, y + (rng() - 0.5) * 8, 85, y + (rng() - 0.5) * 8, 128, y);
    handleCtx.stroke();
  }

  // 3. Sliced Interior Cut Flesh (256x256): fast noise drawImage instead of per-pixel JS loop
  const [cutCanvas, cutCtx] = makeCanvas(256, 256);
  const cutGrad = cutCtx.createRadialGradient(128, 128, 12, 128, 128, 160);
  cutGrad.addColorStop(0, "#fae04b");
  cutGrad.addColorStop(0.65, "#f2cf2e");
  cutGrad.addColorStop(1, "#dbe04e");
  cutCtx.fillStyle = cutGrad;
  cutCtx.fillRect(0, 0, 256, 256);

  const [noiseCanvas, noiseCtx] = makeCanvas(64, 64);
  const img = noiseCtx.createImageData(64, 64);
  for (let py = 0; py < 64; py++) {
    for (let px = 0; px < 64; px++) {
      const n = tileableFbm2D((px / 64) * 8, (py / 64) * 8, 8, 811);
      const bright = n > 0.5 ? 255 : 210;
      const idx = (py * 64 + px) * 4;
      img.data[idx] = bright;
      img.data[idx + 1] = bright - 12;
      img.data[idx + 2] = 90;
      img.data[idx + 3] = Math.round(Math.abs(n - 0.5) * 55);
    }
  }
  noiseCtx.putImageData(img, 0, 0);
  cutCtx.drawImage(noiseCanvas, 0, 0, 256, 256);

  for (let i = 0; i < 95; i++) {
    const angle = rng() * Math.PI * 2;
    const r0 = 14 + rng() * 30;
    const r1 = 70 + rng() * 60;
    cutCtx.strokeStyle = `rgba(255, 248, 195, ${(0.08 + rng() * 0.14).toFixed(3)})`;
    cutCtx.lineWidth = 0.6 + rng() * 0.8;
    cutCtx.beginPath();
    cutCtx.moveTo(128 + Math.cos(angle) * r0, 128 + Math.sin(angle) * r0);
    cutCtx.lineTo(128 + Math.cos(angle) * r1, 128 + Math.sin(angle) * r1);
    cutCtx.stroke();
  }

  // 4. Fibrous Mango Seed / Gutli (128x128)
  const [seedCanvas, seedCtx] = makeCanvas(128, 128);
  seedCtx.fillStyle = "#d9c68d";
  seedCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 120; i++) {
    const x = rng() * 128;
    seedCtx.strokeStyle = `rgba(180,152,96,${(0.18 + rng() * 0.28).toFixed(2)})`;
    seedCtx.lineWidth = 0.6 + rng() * 1.1;
    seedCtx.beginPath();
    seedCtx.moveTo(x, 0);
    seedCtx.bezierCurveTo(x + 6, 42, x - 6, 84, x + (rng() - 0.5) * 8, 128);
    seedCtx.stroke();
  }

  // 5. Aamrasa Heritage Jar Label (512x256)
  const [labelCanvas, labelCtx] = makeCanvas(512, 256);
  const labelBg = labelCtx.createLinearGradient(0, 0, 512, 256);
  labelBg.addColorStop(0, "#1c130e");
  labelBg.addColorStop(0.5, "#251912");
  labelBg.addColorStop(1, "#1a110c");
  labelCtx.fillStyle = labelBg;
  labelCtx.fillRect(0, 0, 512, 256);

  labelCtx.strokeStyle = "#d89c3c";
  labelCtx.lineWidth = 2;
  labelCtx.strokeRect(12, 12, 488, 232);
  labelCtx.strokeStyle = "rgba(216, 156, 60, 0.45)";
  labelCtx.lineWidth = 1;
  labelCtx.strokeRect(19, 19, 474, 218);

  labelCtx.textAlign = "center";
  labelCtx.fillStyle = "#d89c3c";
  labelCtx.font = '500 11px "Inter", sans-serif';
  labelCtx.fillText("EST. 1962  ·  RATNAGIRI", 256, 56);

  labelCtx.fillStyle = "#f4ead5";
  labelCtx.font = '600 58px "Cormorant Garamond", Georgia, serif';
  labelCtx.fillText("Aamrasa", 256, 122);

  labelCtx.strokeStyle = "rgba(216, 156, 60, 0.75)";
  labelCtx.lineWidth = 1.2;
  labelCtx.beginPath();
  labelCtx.moveTo(156, 143);
  labelCtx.lineTo(356, 143);
  labelCtx.stroke();

  labelCtx.fillStyle = "#e6d8bd";
  labelCtx.font = '500 12px "Inter", sans-serif';
  labelCtx.fillText("HAND-CRAFTED RAW MANGO PICKLE", 256, 172);

  labelCtx.fillStyle = "#b7a282";
  labelCtx.font = '400 9px "Inter", sans-serif';
  labelCtx.fillText("SUN-CURED KONKAN KAIRI  ·  COLD-PRESSED MUSTARD OIL", 256, 198);
  labelCtx.fillText("9 HAND-GROUND HEIRLOOM SPICES  ·  SMALL BATCH", 256, 215);

  const toTex = (canvas: HTMLCanvasElement, srgb: boolean, repeat = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  const textures = {
    steelBump: toTex(steelBumpCanvas, false, true),
    steelRoughness: toTex(steelRoughCanvas, false, true),
    handleAlbedo: toTex(handleCanvas, true, true),
    cutFleshAlbedo: toTex(cutCanvas, true, false),
    seedAlbedo: toTex(seedCanvas, true, true),
    jarLabelAlbedo: toTex(labelCanvas, true, false),
  };

  return {
    ...textures,
    dispose: () => {
      textures.steelBump.dispose();
      textures.steelRoughness.dispose();
      textures.handleAlbedo.dispose();
      textures.cutFleshAlbedo.dispose();
      textures.seedAlbedo.dispose();
      textures.jarLabelAlbedo.dispose();
    },
  };
}

let cachedPhase4Textures: Phase4TextureSet | null = null;
let phase4TextureRefCount = 0;

/** Acquires a shared ref-counted Phase 4 texture pool. */
export function createPhase4Textures(): Phase4TextureSet {
  if (!cachedPhase4Textures) {
    cachedPhase4Textures = buildPhase4Textures();
  }
  phase4TextureRefCount++;

  let released = false;
  const current = cachedPhase4Textures;
  return {
    ...current,
    dispose: () => {
      if (released) return;
      released = true;
      phase4TextureRefCount = Math.max(0, phase4TextureRefCount - 1);
      if (phase4TextureRefCount === 0 && cachedPhase4Textures === current) {
        current.dispose();
        cachedPhase4Textures = null;
      }
    },
  };
}
