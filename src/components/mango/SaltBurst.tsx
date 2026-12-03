import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { introOffset } from "./mangoState";
import { createRng } from "./procedural/prng";

const PARTICLE_COUNT = 520;

function createCrystalSprite(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.45, "rgba(255, 252, 242, 0.85)");
    grad.addColorStop(0.8, "rgba(255, 248, 232, 0.2)");
    grad.addColorStop(1, "rgba(255, 248, 232, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic impact burst of coarse sea salt crystals, turmeric flecks,
 * and chilli embers triggered on the mango's first landing contact.
 */
export function SaltBurst() {
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);

  const { velocities, geo, sprite } = useMemo(() => {
    const rng = createRng(19620809);
    const v = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const positions = new Float32Array(PARTICLE_COUNT * 3);

    const saltColor = new THREE.Color("#f5efe4");
    const turmericColor = new THREE.Color("#e8a52a");
    const chilliColor = new THREE.Color("#c43d22");
    const chosen = new THREE.Color();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = rng() * Math.PI * 2;
      const speed = 0.55 + rng() * 2.55;
      v[i * 3] = Math.cos(angle) * speed * 1.38;
      v[i * 3 + 1] = 0.75 + rng() * 2.45;
      v[i * 3 + 2] = Math.sin(angle) * speed * 0.58;

      const roll = rng();
      if (roll < 0.7) {
        chosen.copy(saltColor);
      } else if (roll < 0.88) {
        chosen.copy(turmericColor);
      } else {
        chosen.copy(chilliColor);
      }
      colors[i * 3] = chosen.r;
      colors[i * 3 + 1] = chosen.g;
      colors[i * 3 + 2] = chosen.b;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    return { velocities: v, geo: g, sprite: createCrystalSprite() };
  }, []);

  useEffect(() => {
    return () => {
      geo.dispose();
      sprite.dispose();
    };
  }, [geo, sprite]);

  useFrame(() => {
    const b = introOffset.burst;
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;

    pts.visible = b > 0 && b < 0.995;
    if (!pts.visible) return;

    const t = b * 1.38;
    const posAttr = geo.attributes["position"] as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const floorY = introOffset.burstY - 0.14;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const vx = velocities[i * 3] ?? 0;
      const vy = velocities[i * 3 + 1] ?? 0;
      const vz = velocities[i * 3 + 2] ?? 0;
      arr[i * 3] = introOffset.burstX + vx * t;
      arr[i * 3 + 1] = Math.max(introOffset.burstY + vy * t - 4.4 * t * t, floorY);
      arr[i * 3 + 2] = vz * t;
    }

    posAttr.needsUpdate = true;
    mat.opacity = 0.92 * (1 - b * b);
  });

  return (
    <points ref={pointsRef} geometry={geo} visible={false}>
      <pointsMaterial
        ref={matRef}
        map={sprite}
        vertexColors
        size={0.075}
        sizeAttenuation
        transparent
        alphaTest={0.02}
        depthWrite={false}
      />
    </points>
  );
}
