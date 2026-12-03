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

/**
 * Generates deterministic PBR-inspired procedural textures for the raw Konkan mango,
 * peel pith, interior flesh, woody stem, and salt/spice crystal splash.
 */
export function createMangoTextures(): MangoTextureSet {
  const rng = createRng(19620415);

  // 1. Skin Albedo (1024x1024): vibrant fresh raw green mango skin with crisp lenticels
  const [skinCanvas, skinCtx] = makeCanvas(1024, 1024);
  const baseGrad = skinCtx.createLinearGradient(0, 0, 0, 1024);
  baseGrad.addColorStop(0.0, "#316812"); // rich deep green around stem shoulder
  baseGrad.addColorStop(0.22, "#468918");
  baseGrad.addColorStop(0.55, "#59a11e");
  baseGrad.addColorStop(0.84, "#6eb528");
  baseGrad.addColorStop(1.0, "#83c434"); // bright lime-green apex
  skinCtx.fillStyle = baseGrad;
  skinCtx.fillRect(0, 0, 1024, 1024);

  // Seamless chlorophyll mottling from 256x256 tileable FBM upscaled smoothly
  const mottleLayer = buildNoiseLayer(256, 256, 8, 8, 401, (n) => {
    const tone = n > 0.5 ? 155 : 42;
    const green = n > 0.5 ? 215 : 108;
    const alpha = Math.round(Math.abs(n - 0.5) * 130);
    return [tone, green, 26, alpha];
  });
  skinCtx.save();
  skinCtx.globalAlpha = 0.38;
  skinCtx.drawImage(mottleLayer, 0, 0, 1024, 1024);
  skinCtx.restore();

  // Luminous chartreuse-lime cheek highlight (wrapped around u = 0 / 1)
  const blush = skinCtx.createRadialGradient(0, 340, 20, 0, 340, 350);
  blush.addColorStop(0, "rgba(176, 224, 62, 0.38)");
  blush.addColorStop(0.55, "rgba(138, 198, 48, 0.18)");
  blush.addColorStop(1, "rgba(138, 198, 48, 0)");
  skinCtx.fillStyle = blush;
  skinCtx.fillRect(0, 0, 1024, 1024);
  skinCtx.save();
  skinCtx.translate(1024, 0);
  skinCtx.fillStyle = blush;
  skinCtx.fillRect(-1024, 0, 1024, 1024);
  skinCtx.restore();

  // Subtle dark olive latex ring right around stem cavity (top edge y=0..56)
  const sapGrad = skinCtx.createLinearGradient(0, 0, 0, 56);
  sapGrad.addColorStop(0, "rgba(28, 48, 12, 0.65)");
  sapGrad.addColorStop(0.6, "rgba(44, 78, 18, 0.22)");
  sapGrad.addColorStop(1, "rgba(44, 78, 18, 0)");
  skinCtx.fillStyle = sapGrad;
  skinCtx.fillRect(0, 0, 1024, 56);

  // Soft natural green blotches (wrapped across U seam)
  for (let i = 0; i < 200; i++) {
    const x = rng() * 1024;
    const y = 30 + rng() * 964;
    const rx = 18 + rng() * 52;
    const ry = 10 + rng() * 34;
    const rot = rng() * Math.PI;
    const rCol = Math.round(74 + rng() * 56);
    const gCol = Math.round(145 + rng() * 55);
    const alpha = 0.05 + rng() * 0.09;
    skinCtx.fillStyle = `rgba(${rCol},${gCol},28,${alpha.toFixed(3)})`;
    drawWrapped(1024, x, 75, (ox) => {
      skinCtx.beginPath();
      skinCtx.ellipse(ox, y, rx, ry, rot, 0, Math.PI * 2);
      skinCtx.fill();
    });
  }

  // Crisp bright lime-yellow mango lenticel speckles matching real kairi skin
  for (let i = 0; i < 3000; i++) {
    const x = rng() * 1024;
    const y = Math.pow(rng(), 0.88) * 1005 + 10;
    const radius = 0.6 + rng() * 1.45;
    const alpha = 0.22 + rng() * 0.42;
    const col = rng() > 0.25 ? "204,236,120" : "234,244,174";
    skinCtx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
    drawWrapped(1024, x, 4, (ox) => {
      skinCtx.beginPath();
      skinCtx.arc(ox, y, radius, 0, Math.PI * 2);
      skinCtx.fill();
    });
  }

  // 2. Skin Bump (512x512) & Roughness (512x512)
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 512);
  const bumpNoise = buildNoiseLayer(256, 256, 12, 12, 709, (n) => {
    const v = Math.round(115 + n * 34);
    return [v, v, v, 255];
  });
  bumpCtx.drawImage(bumpNoise, 0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 0.55 + rng() * 1.05;
    const light = rng() > 0.35 ? 178 : 98;
    bumpCtx.fillStyle = `rgba(${light},${light},${light},0.24)`;
    drawWrapped(512, x, 3, (ox) => {
      bumpCtx.beginPath();
      bumpCtx.arc(ox, y, r, 0, Math.PI * 2);
      bumpCtx.fill();
    });
  }

  const [roughCanvas, roughCtx] = makeCanvas(512, 512);
  const roughNoise = buildNoiseLayer(256, 256, 8, 8, 919, (n) => {
    // Fresh waxy cuticle sheen (~0.28..0.46 gray values)
    const v = Math.round(72 + n * 48);
    return [v, v, v, 255];
  });
  roughCtx.drawImage(roughNoise, 0, 0, 512, 512);

  // 3. Inner Peel Pith Albedo (512x512): translucent pale celadon-green pith (not thick white banana pith)
  const [pithCanvas, pithCtx] = makeCanvas(512, 512);
  const pithGrad = pithCtx.createLinearGradient(0, 0, 0, 512);
  pithGrad.addColorStop(0, "#9ec25d");
  pithGrad.addColorStop(0.5, "#b7d176");
  pithGrad.addColorStop(1, "#c8d87e");
  pithCtx.fillStyle = pithGrad;
  pithCtx.fillRect(0, 0, 512, 512);
  const pithNoise = buildNoiseLayer(128, 128, 6, 10, 1201, (n) => {
    const v = Math.round(170 + n * 35);
    return [v, Math.round(198 + n * 30), Math.round(104 + n * 24), 80];
  });
  pithCtx.drawImage(pithNoise, 0, 0, 512, 512);

  // 4. Raw Flesh Albedo & Bump (512x512): crisp tart pale greenish-gold kairi flesh
  const [fleshCanvas, fleshCtx] = makeCanvas(512, 512);
  const fleshGrad = fleshCtx.createLinearGradient(0, 0, 0, 512);
  fleshGrad.addColorStop(0, "#cde06b");
  fleshGrad.addColorStop(0.35, "#e6dc74");
  fleshGrad.addColorStop(0.75, "#ede07e");
  fleshGrad.addColorStop(1, "#d9db6e");
  fleshCtx.fillStyle = fleshGrad;
  fleshCtx.fillRect(0, 0, 512, 512);

  // Subtle crisp raw-mango fibers running stem to beak
  for (let i = 0; i < 360; i++) {
    const x = rng() * 512;
    const alpha = 0.08 + rng() * 0.16;
    const gCol = Math.round(218 + rng() * 32);
    fleshCtx.strokeStyle = `rgba(255,${gCol},138,${alpha.toFixed(3)})`;
    fleshCtx.lineWidth = 0.6 + rng() * 1.4;
    const cx1 = x + (rng() - 0.5) * 28;
    const cx2 = x + (rng() - 0.5) * 28;
    drawWrapped(512, x, 24, (ox) => {
      const dx = ox - x;
      fleshCtx.beginPath();
      fleshCtx.moveTo(ox, 0);
      fleshCtx.bezierCurveTo(cx1 + dx, 170, cx2 + dx, 340, ox + (rng() - 0.5) * 12, 512);
      fleshCtx.stroke();
    });
  }

  const [fleshBumpCanvas, fleshBumpCtx] = makeCanvas(256, 256);
  const fleshBumpNoise = buildNoiseLayer(128, 128, 10, 4, 1543, (n) => {
    const v = Math.round(112 + n * 36);
    return [v, v, v, 255];
  });
  fleshBumpCtx.drawImage(fleshBumpNoise, 0, 0, 256, 256);

  // 5. Woody Stem Bark Albedo (256x256)
  const [stemCanvas, stemCtx] = makeCanvas(256, 256);
  const stemGrad = stemCtx.createLinearGradient(0, 0, 0, 256);
  stemGrad.addColorStop(0, "#4c3b1e");
  stemGrad.addColorStop(0.65, "#3d3b1b");
  stemGrad.addColorStop(1, "#354918");
  stemCtx.fillStyle = stemGrad;
  stemCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256;
    stemCtx.strokeStyle = `rgba(34,26,12,${(0.15 + rng() * 0.25).toFixed(2)})`;
    stemCtx.lineWidth = 1 + rng() * 1.5;
    stemCtx.beginPath();
    stemCtx.moveTo(x, 0);
    stemCtx.lineTo(x + (rng() - 0.5) * 8, 256);
    stemCtx.stroke();
  }

  // 6. Mango Leaf Albedo & Bump (256x512): emerald leaf blade with midrib & pinnate veins
  const [leafCanvas, leafCtx] = makeCanvas(256, 512);
  const leafGrad = leafCtx.createLinearGradient(0, 512, 0, 0);
  leafGrad.addColorStop(0.0, "#1c4d11");
  leafGrad.addColorStop(0.45, "#266818");
  leafGrad.addColorStop(0.85, "#368020");
  leafGrad.addColorStop(1.0, "#469428");
  leafCtx.fillStyle = leafGrad;
  leafCtx.fillRect(0, 0, 256, 512);

  const [leafBumpCanvas, leafBumpCtx] = makeCanvas(256, 512);
  leafBumpCtx.fillStyle = "#808080";
  leafBumpCtx.fillRect(0, 0, 256, 512);

  // Curved pinnate veins radiating from central midrib
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 15; k++) {
      const y0 = 460 - k * 28;
      const yEnd = y0 - 44;
      const xEnd = 128 + side * 124;

      leafCtx.strokeStyle = "rgba(182, 224, 128, 0.45)";
      leafCtx.lineWidth = 1.6;
      leafCtx.beginPath();
      leafCtx.moveTo(128, y0);
      leafCtx.quadraticCurveTo(128 + side * 62, y0 - 12, xEnd, yEnd);
      leafCtx.stroke();

      leafBumpCtx.strokeStyle = "rgba(215, 215, 215, 0.55)";
      leafBumpCtx.lineWidth = 2;
      leafBumpCtx.beginPath();
      leafBumpCtx.moveTo(128, y0);
      leafBumpCtx.quadraticCurveTo(128 + side * 62, y0 - 12, xEnd, yEnd);
      leafBumpCtx.stroke();
    }
  }

  // Central midrib vein
  const midribGrad = leafCtx.createLinearGradient(122, 0, 134, 0);
  midribGrad.addColorStop(0, "rgba(154, 206, 98, 0.15)");
  midribGrad.addColorStop(0.5, "rgba(202, 232, 138, 0.85)");
  midribGrad.addColorStop(1, "rgba(154, 206, 98, 0.15)");
  leafCtx.fillStyle = midribGrad;
  leafCtx.fillRect(122, 12, 12, 496);
  leafBumpCtx.fillStyle = "#d8d8d8";
  leafBumpCtx.fillRect(124, 12, 8, 496);

  // 7. Crystalline Radial Sprite (64x64) for Salt & Spice Burst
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
    tex.anisotropy = 4; // Balanced for integrated Intel graphics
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
