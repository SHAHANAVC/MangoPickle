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

/**
 * Generates deterministic textures for the stainless-steel chef's knife,
 * sliced raw mango interior faces, fibrous seed, and Aamrasa heritage jar label.
 */
export function createPhase4Textures(): Phase4TextureSet {
  const rng = createRng(19621123);

  // 1. Brushed Stainless Steel (256x256)
  const [steelRoughCanvas, steelRoughCtx] = makeCanvas(256, 256);
  const [steelBumpCanvas, steelBumpCtx] = makeCanvas(256, 256);
  steelRoughCtx.fillStyle = "#3c3c3c";
  steelRoughCtx.fillRect(0, 0, 256, 256);
  steelBumpCtx.fillStyle = "#808080";
  steelBumpCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = Math.round(46 + rng() * 34);
    steelRoughCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    steelRoughCtx.fillRect(0, y, 256, 1);
    const bump = Math.round(118 + rng() * 20);
    steelBumpCtx.fillStyle = `rgb(${bump},${bump},${bump})`;
    steelBumpCtx.fillRect(0, y, 256, 1);
  }

  // 2. Dark Walnut Handle Grain (256x256)
  const [handleCanvas, handleCtx] = makeCanvas(256, 256);
  handleCtx.fillStyle = "#2b190f";
  handleCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const y = rng() * 256;
    const tone = Math.round(28 + rng() * 30);
    handleCtx.strokeStyle = `rgba(${tone + 18},${tone},${Math.max(8, tone - 12)},0.45)`;
    handleCtx.lineWidth = 1 + rng() * 2.2;
    handleCtx.beginPath();
    handleCtx.moveTo(0, y);
    handleCtx.bezierCurveTo(85, y + (rng() - 0.5) * 14, 170, y + (rng() - 0.5) * 14, 256, y);
    handleCtx.stroke();
  }

  // 3. Sliced Interior Cut Flesh (512x512): juicy golden-yellow sliced mango cubes (matching slice.jpg)
  const [cutCanvas, cutCtx] = makeCanvas(512, 512);
  const cutGrad = cutCtx.createRadialGradient(256, 256, 24, 256, 256, 320);
  cutGrad.addColorStop(0, "#fae04b");
  cutGrad.addColorStop(0.65, "#f2cf2e");
  cutGrad.addColorStop(1, "#dbe04e");
  cutCtx.fillStyle = cutGrad;
  cutCtx.fillRect(0, 0, 512, 512);

  const img = cutCtx.getImageData(0, 0, 512, 512);
  for (let py = 0; py < 512; py += 2) {
    for (let px = 0; px < 512; px += 2) {
      const n = tileableFbm2D((px / 512) * 10, (py / 512) * 10, 10, 811);
      const delta = Math.round((n - 0.5) * 18);
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const idx = ((py + dy) * 512 + (px + dx)) * 4;
          img.data[idx] = Math.min(255, Math.max(0, (img.data[idx] ?? 220) + delta));
          img.data[idx + 1] = Math.min(255, Math.max(0, (img.data[idx + 1] ?? 220) + delta));
        }
      }
    }
  }
  cutCtx.putImageData(img, 0, 0);

  // Fine crisp moisture rays on sliced faces
  for (let i = 0; i < 180; i++) {
    const angle = rng() * Math.PI * 2;
    const r0 = 30 + rng() * 60;
    const r1 = 140 + rng() * 120;
    cutCtx.strokeStyle = `rgba(255, 248, 195, ${(0.08 + rng() * 0.14).toFixed(3)})`;
    cutCtx.lineWidth = 0.8 + rng() * 1.2;
    cutCtx.beginPath();
    cutCtx.moveTo(256 + Math.cos(angle) * r0, 256 + Math.sin(angle) * r0);
    cutCtx.lineTo(256 + Math.cos(angle) * r1, 256 + Math.sin(angle) * r1);
    cutCtx.stroke();
  }

  // 4. Fibrous Mango Seed / Gutli (256x256)
  const [seedCanvas, seedCtx] = makeCanvas(256, 256);
  seedCtx.fillStyle = "#d9c68d";
  seedCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = rng() * 256;
    seedCtx.strokeStyle = `rgba(180,152,96,${(0.18 + rng() * 0.28).toFixed(2)})`;
    seedCtx.lineWidth = 0.8 + rng() * 1.6;
    seedCtx.beginPath();
    seedCtx.moveTo(x, 0);
    seedCtx.bezierCurveTo(x + 12, 85, x - 12, 170, x + (rng() - 0.5) * 14, 256);
    seedCtx.stroke();
  }

  // 5. Aamrasa Heritage Jar Label (1024x512) matching brand palette & typography
  const [labelCanvas, labelCtx] = makeCanvas(1024, 512);
  const labelBg = labelCtx.createLinearGradient(0, 0, 1024, 512);
  labelBg.addColorStop(0, "#1c130e");
  labelBg.addColorStop(0.5, "#251912");
  labelBg.addColorStop(1, "#1a110c");
  labelCtx.fillStyle = labelBg;
  labelCtx.fillRect(0, 0, 1024, 512);

  // Outer & inner saffron-gold hairline frames
  labelCtx.strokeStyle = "#d89c3c";
  labelCtx.lineWidth = 4;
  labelCtx.strokeRect(24, 24, 976, 464);
  labelCtx.strokeStyle = "rgba(216, 156, 60, 0.45)";
  labelCtx.lineWidth = 1.5;
  labelCtx.strokeRect(38, 38, 948, 436);

  labelCtx.textAlign = "center";
  labelCtx.fillStyle = "#d89c3c";
  labelCtx.font = '500 22px "Inter", sans-serif';
  labelCtx.fillText("EST. 1962  ·  RATNAGIRI", 512, 112);

  labelCtx.fillStyle = "#f4ead5";
  labelCtx.font = '600 116px "Cormorant Garamond", Georgia, serif';
  labelCtx.fillText("Aamrasa", 512, 244);

  // Subtle decorative divider
  labelCtx.strokeStyle = "rgba(216, 156, 60, 0.75)";
  labelCtx.lineWidth = 2;
  labelCtx.beginPath();
  labelCtx.moveTo(312, 286);
  labelCtx.lineTo(712, 286);
  labelCtx.stroke();

  labelCtx.fillStyle = "#e6d8bd";
  labelCtx.font = '500 24px "Inter", sans-serif';
  labelCtx.fillText("HAND-CRAFTED RAW MANGO PICKLE", 512, 344);

  labelCtx.fillStyle = "#b7a282";
  labelCtx.font = '400 18px "Inter", sans-serif';
  labelCtx.fillText("SUN-CURED KONKAN KAIRI  ·  COLD-PRESSED MUSTARD OIL", 512, 396);
  labelCtx.fillText("9 HAND-GROUND HEIRLOOM SPICES  ·  SMALL BATCH", 512, 430);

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
