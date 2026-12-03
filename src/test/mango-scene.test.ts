import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  FLESH_INSET,
  buildCalyxGeometry,
  buildHelixPeelRibbon,
  buildLeafGeometry,
  buildStemGeometry,
  buildSurface,
  mangoPoint,
  updateHelixPeelRibbon,
} from "@/components/mango/mangoShape";
import {
  REST_MANGO_POSE,
  cutState,
  introOffset,
  jarState,
  mango,
  resetStoryState,
} from "@/components/mango/mangoState";
import {
  buildJarLidGeometry,
  buildJarOilGeometry,
  buildJarSpiceMatrices,
  buildMangoChunks,
  buildMangoSeedGeometry,
  buildPickleJarGeometry,
} from "@/components/mango/procedural/phase4Geometry";
import { createRng, tileableFbm2D } from "@/components/mango/procedural/prng";

describe("Deterministic PRNG & noise", () => {
  it("produces identical sequences for the same seed", () => {
    const a = createRng(19620415);
    const b = createRng(19620415);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
    expect(tileableFbm2D(2.4, 3.1, 8, 401)).toBe(tileableFbm2D(2.4, 3.1, 8, 401));
  });
});

describe("Mango geometry & horizontal spiral peel", () => {
  it("evaluates finite pole-safe coordinates at apex and stem shoulder", () => {
    const beak = mangoPoint(0, 0, FLESH_INSET);
    const mid = mangoPoint(0.6, Math.PI * 0.5, FLESH_INSET);
    const stem = mangoPoint(1, Math.PI, FLESH_INSET);

    for (const p of [beak, mid, stem]) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(Number.isFinite(p.z)).toBe(true);
    }
    expect(mid.z).toBeGreaterThan(0);
    expect(stem.y).toBeGreaterThan(beak.y);
  });

  it("updates horizontal spiral peel ribbon deterministically and resets cleanly at peel=0", () => {
    const ribbon = buildHelixPeelRibbon(24, 4);
    expect(ribbon.geo.groups).toHaveLength(2);

    const posAttr = ribbon.geo.attributes["position"] as THREE.BufferAttribute;

    updateHelixPeelRibbon(ribbon, 0.6);
    let nonZeroCount = 0;
    for (let i = 0; i < posAttr.array.length; i++) {
      const val = posAttr.array[i]!;
      expect(Number.isFinite(val)).toBe(true);
      if (Math.abs(val) > 1e-4) nonZeroCount++;
    }
    expect(nonZeroCount).toBeGreaterThan(0);

    updateHelixPeelRibbon(ribbon, 0);
    for (let i = 0; i < posAttr.array.length; i++) {
      expect(posAttr.array[i]).toBe(0);
    }

    ribbon.geo.dispose();
  });

  it("builds flesh, stem, calyx, and leaf geometries cleanly", () => {
    const flesh = buildSurface(0, 1, 0, Math.PI * 2, 16, 20, FLESH_INSET);
    const stem = buildStemGeometry();
    const calyx = buildCalyxGeometry();
    const leaf = buildLeafGeometry();

    expect(flesh.attributes["position"]?.count).toBeGreaterThan(0);
    expect(stem.attributes["position"]?.count).toBeGreaterThan(0);
    expect(calyx.attributes["position"]?.count).toBeGreaterThan(0);
    expect(leaf.attributes["position"]?.count).toBeGreaterThan(0);

    flesh.dispose();
    stem.dispose();
    calyx.dispose();
    leaf.dispose();
  });
});

describe("Phase 4 mango chunks & pickle jar geometry", () => {
  it("builds 20 closed pickle cubes inside jar bounds, plus seed, jar, oil, lid, and spices", () => {
    const chunks = buildMangoChunks();
    expect(chunks).toHaveLength(20);
    for (const c of chunks) {
      expect(c.geo.groups).toHaveLength(2);
      expect(c.geo.attributes["position"]?.count).toBeGreaterThan(0);
      // Every chunk slot stays inside the glass jar cavity radius (< 0.50)
      expect(Math.hypot(c.jarSlot.x, c.jarSlot.z)).toBeLessThan(0.5);
      c.geo.dispose();
    }

    const seed = buildMangoSeedGeometry();
    const jar = buildPickleJarGeometry();
    const oil = buildJarOilGeometry();
    const lid = buildJarLidGeometry();
    const spices = buildJarSpiceMatrices();

    expect(seed.attributes["position"]?.count).toBeGreaterThan(0);
    expect(jar.attributes["position"]?.count).toBeGreaterThan(0);
    expect(oil.attributes["position"]?.count).toBeGreaterThan(0);
    expect(lid.attributes["position"]?.count).toBeGreaterThan(0);
    expect(spices.mustardMatrices.length).toBeGreaterThan(0);
    expect(spices.fenugreekMatrices.length).toBeGreaterThan(0);
    expect(spices.chilliMatrices.length).toBeGreaterThan(0);

    seed.dispose();
    jar.dispose();
    oil.dispose();
    lid.dispose();
  });
});

describe("Story state reset & intro/scroll isolation", () => {
  it("resets cleanly for fresh intro and settled mid-scroll states", () => {
    mango.y = 1.5;
    mango.peel = 0.8;
    introOffset.weight = 0.3;
    cutState.active = 1;
    jarState.visible = 1;

    resetStoryState(false);
    expect(mango.y).toBe(REST_MANGO_POSE.y);
    expect(mango.peel).toBe(0);
    expect(introOffset.weight).toBe(1);
    expect(introOffset.y).toBeGreaterThan(0);
    expect(cutState.active).toBe(0);
    expect(jarState.visible).toBe(0);

    resetStoryState(true);
    expect(introOffset.weight).toBe(0);
    expect(introOffset.y).toBe(0);
    expect(introOffset.burst).toBe(1);
  });
});
