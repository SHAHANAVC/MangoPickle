/**
 * Modular 3D Asset Registry.
 *
 * All hero objects bind to GSAP state via unified React Three Fiber rig contracts.
 * Currently configured to use upgraded procedural placeholders (`source: "procedural"`).
 *
 * To swap in realistic Blender `.glb` assets later without touching GSAP or scroll logic:
 * 1. Place the Draco-compressed `.glb` in `public/models/` (matching `glbUrl` below).
 * 2. Ensure its scene nodes/clips match the contract documented in `contract`.
 * 3. Switch `source` from `"procedural"` to `"glb"`.
 */

export type AssetSourceMode = "procedural" | "glb";

export interface MangoAssetEntry {
  readonly id: string;
  readonly source: AssetSourceMode;
  readonly glbUrl: string;
  readonly expectedClipName?: string;
  readonly expectedNodePrefix?: string;
}

export interface StudioEnvEntry {
  readonly id: string;
  readonly source: AssetSourceMode;
  readonly hdrUrl: string;
}

export const ASSET_MANIFEST = {
  rawMango: {
    id: "raw-mango",
    source: "procedural" as AssetSourceMode,
    glbUrl: "/models/raw-mango.glb",
    expectedClipName: "PeelAction",
    expectedNodePrefix: "Strip_",
  } satisfies MangoAssetEntry,

  cutAssembly: {
    id: "mango-cut-assembly",
    source: "procedural" as AssetSourceMode,
    glbUrl: "/models/mango-cut-assembly.glb",
    expectedClipName: "CutExplodeAction",
    expectedNodePrefix: "Chunk_",
  } satisfies MangoAssetEntry,

  knife: {
    id: "chef-knife",
    source: "procedural" as AssetSourceMode,
    glbUrl: "/models/chef-knife.glb",
  } satisfies MangoAssetEntry,

  pickleJar: {
    id: "pickle-jar",
    source: "procedural" as AssetSourceMode,
    glbUrl: "/models/pickle-jar.glb",
    expectedClipName: "JarSealAction",
  } satisfies MangoAssetEntry,

  studioEnv: {
    id: "studio-hdri",
    source: "procedural" as AssetSourceMode,
    hdrUrl: "/env/aamrasa-studio.hdr",
  } satisfies StudioEnvEntry,
} as const;

export interface MangoRigContractProps {
  /** Called once the active rig geometry/model is mounted and ready. */
  onReady?: () => void;
}
