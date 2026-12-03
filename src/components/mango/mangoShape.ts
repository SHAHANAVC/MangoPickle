import * as THREE from "three";

/**
 * Procedural Indian raw mango surface & horizontal spiral peel ribbon geometry.
 *
 * - Smooth, plump Alphonso/Kairi silhouette (broad rounded top shoulder, convex
 *   both sides, subtly tapered rounded lower apex, natural cheek depth).
 * - Correct outward CCW front-face winding (`FrontSide`).
 * - Solidified continuous horizontal helical peel ribbon (`buildHelixPeelRibbon` +
 *   `updateHelixPeelRibbon`) synchronized with the GLSL spiral cut on the green skin.
 */

export const HEIGHT = 2.04;
export const PEEL_TURNS = 4.5;
export const STRIP_THICKNESS = 0.014;
export const FLESH_INSET = 0.016;

const _tmpSurf = new THREE.Vector3();
const _tmpOut = new THREE.Vector3();
const _tmpTang = new THREE.Vector3();
const _tmpBinorm = new THREE.Vector3();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a point on the plump raw green mango surface (`v`: 0 = rounded apex,
 * 1 = basal stem cavity; `theta`: 0..2π around the vertical axis).
 */
export function mangoPoint(
  v: number,
  theta: number,
  inset = 0,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const vv = Math.min(Math.max(v, 0), 1);
  const sSpan = 2 * vv - 1;
  // Smooth rounded oval base (never pinches into a sharp garlic/banana horn at top or bottom)
  const oval = Math.sqrt(Math.max(1 - sSpan * sSpan, 0));
  // Fuller upper shoulder (v ~ 0.65..0.85), gently tapered lower apex (v ~ 0.1..0.3)
  const w = 0.69 * oval * (0.76 + 0.34 * vv);
  const stemCavity = smoothstep(0.92, 1.0, vv) * 0.045;

  const c = Math.cos(theta);
  const s = Math.sin(theta);
  // Both dorsal (-x) and ventral (+x) sides remain gently rounded; ventral belly is fuller
  const lobe = 1 + 0.008 * Math.sin(theta * 3 + vv);
  const rxRaw = w * (c > 0 ? 1.11 : 0.89) * lobe;
  const rzRaw = w * 0.78 * lobe;

  // Pole-safe inset: scales smoothly to zero at v=0/v=1 instead of inverting radius
  const radialScale = w > 1e-4 ? Math.max(0, 1 - inset / Math.max(w, inset * 1.45)) : 0;
  const rx = rxRaw * radialScale;
  const rz = rzRaw * radialScale;

  // Subtle classic mango curve (gentle belly +x, softly tucked apex -x) without flat D-edge
  const bend = 0.052 * Math.sin(Math.PI * vv) - 0.055 * Math.pow(1 - vv, 2.3) + 0.006;
  const yScale = 1 - (inset * 1.4) / HEIGHT;
  const shoulderSlant = c * w * 0.065 * smoothstep(0.58, 0.96, vv);
  const y = (vv - 0.5) * HEIGHT * yScale - stemCavity * (1 - inset * 6) + shoulderSlant;

  return out.set(c * rx + bend, y, s * rz);
}

/**
 * Builds a closed surface with correct outward counter-clockwise winding.
 */
export function buildSurface(
  v0: number,
  v1: number,
  t0: number,
  t1: number,
  nv: number,
  nt: number,
  inset = 0,
): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();

  for (let i = 0; i <= nv; i++) {
    for (let j = 0; j <= nt; j++) {
      const v = v0 + ((v1 - v0) * i) / nv;
      const t = t0 + ((t1 - t0) * j) / nt;
      mangoPoint(v, t, inset, p);
      pos.push(p.x, p.y, p.z);
      uv.push(t / (Math.PI * 2), v);
    }
  }

  for (let i = 0; i < nv; i++) {
    for (let j = 0; j < nt; j++) {
      const a = i * (nt + 1) + j;
      const b = a + nt + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface HelixRibbonGeometryData {
  geo: THREE.BufferGeometry;
  nu: number;
  nv: number;
  lastPeel: number;
}

/**
 * Builds a solidified dual-material horizontal spiral peel ribbon mesh:
 * - Group 0: Outer green skin
 * - Group 1: Inner pale celadon pith + beveled edges
 */
export function buildHelixPeelRibbon(nu = 44, nv = 5): HelixRibbonGeometryData {
  const cols = nv + 1;
  const rows = nu + 1;
  const gridVerts = rows * cols;
  const totalVerts = gridVerts * 2;

  const pos = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);

  for (let layer = 0; layer < 2; layer++) {
    const baseOffset = layer * gridVerts;
    for (let i = 0; i <= nu; i++) {
      const s = i / nu;
      for (let j = 0; j <= nv; j++) {
        const w = j / nv;
        const idx = baseOffset + i * cols + j;
        uv[idx * 2] = s * 0.9;
        uv[idx * 2 + 1] = 1 - w;
      }
    }
  }

  const outerIdx: number[] = [];
  const pithIdx: number[] = [];

  // Outer green face
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * cols + j;
      const b = a + cols;
      outerIdx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  // Inner celadon pith face
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = gridVerts + i * cols + j;
      const b = a + cols;
      pithIdx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  // Top & bottom ribbon bevel edges
  for (let i = 0; i < nu; i++) {
    const oTop0 = i * cols;
    const oTop1 = (i + 1) * cols;
    pithIdx.push(oTop0, oTop1, gridVerts + oTop0, oTop1, gridVerts + oTop1, gridVerts + oTop0);

    const oBot0 = i * cols + nv;
    const oBot1 = (i + 1) * cols + nv;
    pithIdx.push(oBot0, gridVerts + oBot0, oBot1, oBot1, gridVerts + oBot0, gridVerts + oBot1);
  }

  // Start & tip end caps
  for (let j = 0; j < nv; j++) {
    pithIdx.push(j, gridVerts + j, j + 1, j + 1, gridVerts + j, gridVerts + j + 1);

    const tip = nu * cols;
    pithIdx.push(
      tip + j,
      tip + j + 1,
      gridVerts + tip + j,
      tip + j + 1,
      gridVerts + tip + j + 1,
      gridVerts + tip + j,
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex([...outerIdx, ...pithIdx]);
  geo.addGroup(0, outerIdx.length, 0);
  geo.addGroup(outerIdx.length, pithIdx.length, 1);

  return { geo, nu, nv, lastPeel: -1 };
}

/**
 * Updates the horizontal spiral peel ribbon to trail seamlessly off the active
 * helical cut edge on the mango, curling horizontally outward and cascading downward.
 */
export function updateHelixPeelRibbon(ribbon: HelixRibbonGeometryData, peel: number): void {
  const { geo, nu, nv } = ribbon;
  const pos = geo.attributes["position"] as THREE.BufferAttribute;
  const uv = geo.attributes["uv"] as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const uvArr = uv.array as Float32Array;
  const cols = nv + 1;
  const gridVerts = (nu + 1) * cols;

  if (peel <= 0.002) {
    arr.fill(0);
    pos.needsUpdate = true;
    return;
  }

  const hCut = Math.min(Math.max(peel, 0), 1) * PEEL_TURNS;
  const maxTrailTurns = 0.88;
  const trailTurns = Math.min(hCut, maxTrailTurns);
  const endDrop = smoothstep(0.9, 1.0, peel);
  const endDropY = -endDrop * endDrop * 2.5;

  for (let i = 0; i <= nu; i++) {
    const s = i / nu; // 0 = attached at active peel cut, 1 = free curling tail
    const h = hCut - s * trailTurns;
    const theta = h * Math.PI * 2;
    const c = Math.cos(theta);
    const sn = Math.sin(theta);

    // Peel flares horizontally outward from mango, twists slightly, and cascades down
    const flare = 0.004 + 0.36 * Math.pow(s, 0.88) + endDrop * 0.18;
    const spiralDrop = -0.82 * Math.pow(s, 1.42) + endDropY;
    const twistAngle = s * 0.85;

    _tmpOut.set(c, 0.08, sn).normalize();
    _tmpTang.set(-sn, -0.05, c).normalize();
    _tmpBinorm.crossVectors(_tmpTang, _tmpOut).normalize();

    const cosTw = Math.cos(twistAngle);
    const sinTw = Math.sin(twistAngle);

    for (let j = 0; j <= nv; j++) {
      const w = j / nv; // 0 = top edge of ribbon, 1 = bottom edge
      const vRaw = 1 - (h + w) / PEEL_TURNS;
      const v = Math.min(Math.max(vRaw, 0.008), 0.992);

      mangoPoint(v, theta, 0, _tmpSurf);

      // Rotate ribbon cross-section slightly outward along normal as it trails
      const widthOffset = (w - 0.5) * 0.06 * s;
      const baseX = _tmpSurf.x + _tmpOut.x * flare + _tmpOut.x * (sinTw * widthOffset);
      const baseY = _tmpSurf.y + spiralDrop + _tmpBinorm.y * ((cosTw - 1) * widthOffset);
      const baseZ = _tmpSurf.z + _tmpOut.z * flare + _tmpOut.z * (sinTw * widthOffset);

      // Outer green skin vertex
      const outIdx = i * cols + j;
      arr[outIdx * 3] = baseX;
      arr[outIdx * 3 + 1] = baseY;
      arr[outIdx * 3 + 2] = baseZ;
      uvArr[outIdx * 2] = h;
      uvArr[outIdx * 2 + 1] = v;

      // Inner celadon pith vertex offset inward along ribbon normal
      const inIdx = gridVerts + outIdx;
      arr[inIdx * 3] = baseX - _tmpOut.x * STRIP_THICKNESS;
      arr[inIdx * 3 + 1] = baseY - _tmpOut.y * STRIP_THICKNESS;
      arr[inIdx * 3 + 2] = baseZ - _tmpOut.z * STRIP_THICKNESS;
      uvArr[inIdx * 2] = h;
      uvArr[inIdx * 2 + 1] = v;
    }
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
}

/** Builds a curved, organically tapered woody mango stem anchored at the basal cavity. */
export function buildStemGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.03, 0.0, 0.0),
    new THREE.Vector3(-0.025, 0.08, 0.01),
    new THREE.Vector3(0.0, 0.17, 0.02),
    new THREE.Vector3(0.03, 0.24, 0.015),
  ]);
  const geo = new THREE.TubeGeometry(curve, 14, 0.034, 10, false);
  const pos = geo.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(Math.max(y / 0.24, 0), 1);
    const taper = 1.25 - 0.55 * t;
    pos.setX(i, pos.getX(i) * taper);
    pos.setZ(i, pos.getZ(i) * taper);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Builds a small flared calyx collar hugging the stem base inside the dimple. */
export function buildCalyxGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.028, 0.02),
    new THREE.Vector2(0.072, 0.008),
    new THREE.Vector2(0.095, -0.012),
    new THREE.Vector2(0.06, -0.022),
    new THREE.Vector2(0.028, -0.012),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/**
 * Builds an arched lanceolate 3D mango leaf blade with petiole and subtle V-fold
 * along the midrib, seated beside the woody stem.
 */
export function buildLeafGeometry(): THREE.BufferGeometry {
  const nu = 22;
  const nw = 8;
  const length = 1.06;
  const maxHalfWidth = 0.24;

  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= nu; i++) {
    const t = i / nu;
    const bladeMask = smoothstep(0.06, 0.16, t);
    const widthProfile =
      bladeMask * Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 - 0.15 * Math.pow(t, 3));
    const halfW = maxHalfWidth * widthProfile + (1 - bladeMask) * 0.012;

    const archX = t * length;
    const archY = Math.sin(t * Math.PI * 0.85) * 0.18 - Math.pow(t, 2.2) * 0.25;

    for (let j = 0; j <= nw; j++) {
      const s = (j / nw) * 2 - 1;
      const foldY = Math.abs(s) * 0.032 * widthProfile;
      const z = s * halfW;
      const curveZ = Math.sin(t * Math.PI) * 0.04;

      pos.push(archX, archY + foldY, z + curveZ);
      uv.push(j / nw, t);
    }
  }

  const cols = nw + 1;
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nw; j++) {
      const a = i * cols + j;
      const b = a + cols;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
