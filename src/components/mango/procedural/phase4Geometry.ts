import * as THREE from "three";
import { FLESH_INSET, HEIGHT, mangoPoint } from "../mangoShape";
import { createRng } from "./prng";

export interface MangoChunkSpec {
  id: number;
  geo: THREE.BufferGeometry;
  /** Center of mass of chunk in mango-local space (used as assembly pivot). */
  origin: THREE.Vector3;
  /** Outward separation vector during the slow-motion mid-air cut burst. */
  explodeOffset: THREE.Vector3;
  explodeRotation: THREE.Euler;
  /** Deterministic packed rest coordinates inside the pickle jar cavity (jar-local space). */
  jarSlot: THREE.Vector3;
  jarRotation: THREE.Euler;
  /** Delay index for staggered falling into the jar. */
  staggerOrder: number;
}

const _tmpV = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();
const _triCenter = new THREE.Vector3();
const _toTri = new THREE.Vector3();

function pushOutwardTri(
  positions: number[],
  indices: number[],
  a: number,
  b: number,
  c: number,
  centroid: THREE.Vector3,
): void {
  const ax = positions[a * 3] ?? 0;
  const ay = positions[a * 3 + 1] ?? 0;
  const az = positions[a * 3 + 2] ?? 0;
  const bx = positions[b * 3] ?? 0;
  const by = positions[b * 3 + 1] ?? 0;
  const bz = positions[b * 3 + 2] ?? 0;
  const cx = positions[c * 3] ?? 0;
  const cy = positions[c * 3 + 1] ?? 0;
  const cz = positions[c * 3 + 2] ?? 0;

  _e1.set(bx - ax, by - ay, bz - az);
  _e2.set(cx - ax, cy - ay, cz - az);
  _n.crossVectors(_e1, _e2);
  _triCenter.set((ax + bx + cx) / 3, (ay + by + cz) / 3, (az + bz + cz) / 3);
  _toTri.subVectors(_triCenter, centroid);

  if (_n.dot(_toTri) >= 0) {
    indices.push(a, b, c);
  } else {
    indices.push(a, c, b);
  }
}

function centerlineAtV(v: number, out = new THREE.Vector3()): THREE.Vector3 {
  const vv = Math.min(Math.max(v, 0), 1);
  const bend = 0.052 * Math.sin(Math.PI * vv) - 0.055 * Math.pow(1 - vv, 2.3) + 0.006;
  const yScale = 1 - (FLESH_INSET * 1.4) / HEIGHT;
  const y = (vv - 0.5) * HEIGHT * yScale;
  return out.set(bend, y, 0);
}

/**
 * Builds a single closed, natural pickle-sized mango wedge centered around its local
 * centroid so individual tumbling & separation pivot cleanly.
 * Group 0 = outer curved raw flesh, Group 1 = flat sliced cut interior faces.
 */
function buildWedgeGeometry(
  v0: number,
  v1: number,
  t0: number,
  t1: number,
): { geo: THREE.BufferGeometry; origin: THREE.Vector3 } {
  const nv = 4;
  const nt = 5;
  const cols = nt + 1;
  const rows = nv + 1;
  const gridVerts = rows * cols;
  const coreRatio = 0.28;

  const worldPos: number[] = [];
  const uvs: number[] = [];
  const pOut = new THREE.Vector3();
  const pCenter = new THREE.Vector3();

  // Layer 0: Outer curved surface; Layer 1: Inner pit-cavity surface
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i <= nv; i++) {
      const v = v0 + ((v1 - v0) * i) / nv;
      for (let j = 0; j <= nt; j++) {
        const t = t0 + ((t1 - t0) * j) / nt;
        mangoPoint(v, t, FLESH_INSET, pOut);
        if (layer === 0) {
          worldPos.push(pOut.x, pOut.y, pOut.z);
        } else {
          centerlineAtV(v, pCenter);
          _tmpV.lerpVectors(pCenter, pOut, coreRatio);
          worldPos.push(_tmpV.x, _tmpV.y, _tmpV.z);
        }
        uvs.push(j / nt, i / nv);
      }
    }
  }

  // Compute centroid for automatic outward triangle orientation & local pivot
  const origin = new THREE.Vector3();
  const totalVerts = gridVerts * 2;
  for (let i = 0; i < totalVerts; i++) {
    origin.x += worldPos[i * 3] ?? 0;
    origin.y += worldPos[i * 3 + 1] ?? 0;
    origin.z += worldPos[i * 3 + 2] ?? 0;
  }
  origin.divideScalar(totalVerts);

  // Recenter positions around chunk origin
  const localPos = new Array<number>(worldPos.length);
  for (let i = 0; i < totalVerts; i++) {
    localPos[i * 3] = (worldPos[i * 3] ?? 0) - origin.x;
    localPos[i * 3 + 1] = (worldPos[i * 3 + 1] ?? 0) - origin.y;
    localPos[i * 3 + 2] = (worldPos[i * 3 + 2] ?? 0) - origin.z;
  }
  const zeroCentroid = new THREE.Vector3(0, 0, 0);

  const outerIdx: number[] = [];
  const cutIdx: number[] = [];

  // Outer flesh face (Group 0)
  for (let i = 0; i < nv; i++) {
    for (let j = 0; j < nt; j++) {
      const a = i * cols + j;
      const b = a + cols;
      pushOutwardTri(localPos, outerIdx, a, b, a + 1, zeroCentroid);
      pushOutwardTri(localPos, outerIdx, a + 1, b, b + 1, zeroCentroid);
    }
  }

  // Inner pit-cavity face (Group 1)
  for (let i = 0; i < nv; i++) {
    for (let j = 0; j < nt; j++) {
      const a = gridVerts + i * cols + j;
      const b = a + cols;
      pushOutwardTri(localPos, cutIdx, a, b, a + 1, zeroCentroid);
      pushOutwardTri(localPos, cutIdx, a + 1, b, b + 1, zeroCentroid);
    }
  }

  // Top & bottom horizontal slice caps (Group 1)
  for (let j = 0; j < nt; j++) {
    const bo0 = j;
    const bo1 = j + 1;
    const bi0 = gridVerts + bo0;
    const bi1 = gridVerts + bo1;
    pushOutwardTri(localPos, cutIdx, bo0, bo1, bi0, zeroCentroid);
    pushOutwardTri(localPos, cutIdx, bo1, bi1, bi0, zeroCentroid);

    const top = nv * cols;
    const to0 = top + j;
    const to1 = top + j + 1;
    const ti0 = gridVerts + to0;
    const ti1 = gridVerts + to1;
    pushOutwardTri(localPos, cutIdx, to0, to1, ti0, zeroCentroid);
    pushOutwardTri(localPos, cutIdx, to1, ti1, ti0, zeroCentroid);
  }

  // Left & right radial slice caps (Group 1)
  for (let i = 0; i < nv; i++) {
    const lo0 = i * cols;
    const lo1 = (i + 1) * cols;
    const li0 = gridVerts + lo0;
    const li1 = gridVerts + lo1;
    pushOutwardTri(localPos, cutIdx, lo0, lo1, li0, zeroCentroid);
    pushOutwardTri(localPos, cutIdx, lo1, li1, li0, zeroCentroid);

    const ro0 = i * cols + nt;
    const ro1 = (i + 1) * cols + nt;
    const ri0 = gridVerts + ro0;
    const ri1 = gridVerts + ro1;
    pushOutwardTri(localPos, cutIdx, ro0, ro1, ri0, zeroCentroid);
    pushOutwardTri(localPos, cutIdx, ro1, ri1, ri0, zeroCentroid);
  }

  // Duplicate cut face vertices with flat normals for crisp sliced edges
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(localPos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex([...outerIdx, ...cutIdx]);
  geo.addGroup(0, outerIdx.length, 0);
  geo.addGroup(outerIdx.length, cutIdx.length, 1);
  geo.computeVertexNormals();

  return { geo, origin };
}

/**
 * Generates 20 natural bite-sized mango pickle cubes/wedges (inspired by diced slice geometry)
 * covering the peeled mango body across 5 vertical tiers x 4 radial sectors, with
 * deterministic packed jar slots inside the mustard oil bed.
 */
export function buildMangoChunks(): MangoChunkSpec[] {
  const rng = createRng(19620714);
  const tiers = [
    [0.05, 0.24],
    [0.24, 0.43],
    [0.43, 0.62],
    [0.62, 0.8],
    [0.8, 0.96],
  ] as const;
  const sectors = 4;
  const chunks: MangoChunkSpec[] = [];

  // 20 deterministic packed coordinates inside jar oil cavity (r < 0.44, y in [-0.74..+0.28])
  const jarSlots: Array<[number, number, number]> = [
    [-0.24, -0.72, 0.16],
    [0.22, -0.7, 0.18],
    [-0.18, -0.71, -0.22],
    [0.2, -0.69, -0.2],
    [0.0, -0.52, 0.26],
    [-0.26, -0.5, -0.02],
    [0.26, -0.49, 0.02],
    [0.0, -0.48, -0.26],
    [-0.18, -0.3, 0.2],
    [0.2, -0.29, 0.18],
    [-0.2, -0.28, -0.18],
    [0.18, -0.27, -0.2],
    [0.0, -0.1, 0.24],
    [-0.25, -0.08, 0.0],
    [0.24, -0.07, -0.02],
    [0.0, -0.06, -0.24],
    [-0.16, 0.12, 0.16],
    [0.18, 0.14, 0.14],
    [-0.16, 0.15, -0.16],
    [0.16, 0.16, -0.14],
  ];

  let idx = 0;
  for (let ti = 0; ti < tiers.length; ti++) {
    const [v0, v1] = tiers[ti]!;
    const tierOffset = (ti % 2) * (Math.PI / sectors);
    for (let si = 0; si < sectors; si++) {
      const t0 = tierOffset + (si / sectors) * Math.PI * 2;
      const t1 = tierOffset + ((si + 1) / sectors) * Math.PI * 2;
      const tMid = (t0 + t1) * 0.5;
      const { geo, origin } = buildWedgeGeometry(v0, v1, t0, t1);

      const radialPush = 0.24 + rng() * 0.16;
      const vertPush = ((v0 + v1) * 0.5 - 0.5) * 0.65;
      const explodeOffset = new THREE.Vector3(
        Math.cos(tMid) * radialPush,
        vertPush,
        Math.sin(tMid) * radialPush * 0.9,
      );
      const explodeRotation = new THREE.Euler(
        (rng() - 0.5) * 0.65,
        (rng() - 0.5) * 0.75,
        (rng() - 0.5) * 0.65,
      );

      const slotCoord = jarSlots[idx] ?? [0, 0, 0];
      const jarSlot = new THREE.Vector3(slotCoord[0], slotCoord[1], slotCoord[2]);
      const jarRotation = new THREE.Euler(
        (rng() - 0.5) * 1.4,
        rng() * Math.PI * 2,
        (rng() - 0.5) * 1.4,
      );

      chunks.push({
        id: idx,
        geo,
        origin,
        explodeOffset,
        explodeRotation,
        jarSlot,
        jarRotation,
        staggerOrder: idx,
      });
      idx++;
    }
  }

  return chunks;
}

/** Builds the flat almond-shaped fibrous mango seed (`gutli`) inside the core. */
export function buildMangoSeedGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 20, 18);
  geo.scale(0.18, 0.68, 0.11);
  return geo;
}

/** Builds an elegant curved stainless-steel chef's knife blade via ExtrudeGeometry. */
export function buildKnifeBladeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Spine runs straight back to heel, cutting edge sweeps up smoothly to tip
  shape.moveTo(-1.35, 0.02);
  shape.quadraticCurveTo(-0.5, -0.09, 0.45, -0.05);
  shape.lineTo(0.45, 0.16);
  shape.quadraticCurveTo(-0.45, 0.17, -1.35, 0.02);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.012);
  geo.computeVertexNormals();
  return geo;
}

/** Builds the contoured glass pickle jar body (`LatheGeometry`, total height ~2.05, mouth radius 0.55). */
export function buildPickleJarGeometry(): THREE.LatheGeometry {
  // Profile from inner/bottom center -> thick glass base -> cylindrical body -> rounded shoulder -> threaded neck -> lip
  const pts = [
    new THREE.Vector2(0.0, -0.96),
    new THREE.Vector2(0.56, -0.96),
    new THREE.Vector2(0.68, -0.88),
    new THREE.Vector2(0.7, -0.78),
    new THREE.Vector2(0.7, 0.44),
    new THREE.Vector2(0.66, 0.58),
    new THREE.Vector2(0.56, 0.68),
    new THREE.Vector2(0.55, 0.78),
    new THREE.Vector2(0.58, 0.81),
    new THREE.Vector2(0.55, 0.85),
    new THREE.Vector2(0.58, 0.89),
    new THREE.Vector2(0.55, 0.93),
    new THREE.Vector2(0.55, 0.99),
    new THREE.Vector2(0.5, 0.99),
    new THREE.Vector2(0.5, 0.72),
  ];
  return new THREE.LatheGeometry(pts, 40);
}

/** Builds the knurled brushed-brass screw lid matching the jar mouth. */
export function buildJarLidGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.605, -0.14),
    new THREE.Vector2(0.615, -0.11),
    new THREE.Vector2(0.61, 0.08),
    new THREE.Vector2(0.57, 0.13),
    new THREE.Vector2(0.42, 0.145),
    new THREE.Vector2(0.0, 0.145),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

export interface SpiceParticleInstances {
  mustardMatrices: THREE.Matrix4[];
  fenugreekMatrices: THREE.Matrix4[];
  chilliMatrices: THREE.Matrix4[];
}

/** Builds the contoured oil volume fitting snugly inside the glass jar base & wall. */
export function buildJarOilGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.64, 0.08),
    new THREE.Vector2(0.64, 1.24),
    new THREE.Vector2(0.58, 1.25),
    new THREE.Vector2(0.0, 1.25),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

/** Generates deterministic spice placements normalized to `y in [0.04..0.95]` inside the oil volume. */
export function buildJarSpiceMatrices(): SpiceParticleInstances {
  const rng = createRng(19621203);
  const mustardMatrices: THREE.Matrix4[] = [];
  const fenugreekMatrices: THREE.Matrix4[] = [];
  const chilliMatrices: THREE.Matrix4[] = [];

  const dummy = new THREE.Object3D();

  const populate = (count: number, target: THREE.Matrix4[], scaleMin: number, scaleMax: number) => {
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rng()) * 0.54;
      const angle = rng() * Math.PI * 2;
      // Normalized inside oil height [0.05..1.16] so scaling `spiceGroup.scale.y = oilLevel` keeps 100% submerged
      const y = 0.05 + Math.pow(rng(), 1.35) * 1.1;
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      const s = scaleMin + rng() * (scaleMax - scaleMin);
      dummy.scale.set(s, s * (0.7 + rng() * 0.5), s);
      dummy.updateMatrix();
      target.push(dummy.matrix.clone());
    }
  };

  populate(110, mustardMatrices, 0.012, 0.02);
  populate(58, fenugreekMatrices, 0.014, 0.024);
  populate(80, chilliMatrices, 0.016, 0.032);

  return { mustardMatrices, fenugreekMatrices, chilliMatrices };
}
