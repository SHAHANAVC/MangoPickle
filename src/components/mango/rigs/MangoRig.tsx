import { ASSET_MANIFEST, type MangoRigContractProps } from "../assets/assetRegistry";
import { ModelSlot } from "../assets/GlbModelSlot";
import { GlbMangoRig } from "./GlbMangoRig";
import { ProceduralMangoRig } from "./ProceduralMangoRig";

export interface MangoRigProps extends MangoRigContractProps {
  reducedMotion?: boolean;
}

/**
 * Unified hero mango rig switching transparently between procedural placeholder
 * and Blender `.glb` according to `ASSET_MANIFEST.rawMango.source`.
 */
export function MangoRig({ reducedMotion = false, onReady }: MangoRigProps) {
  const procedural = (
    <ProceduralMangoRig reducedMotion={reducedMotion} {...(onReady ? { onReady } : {})} />
  );

  const glb = <GlbMangoRig reducedMotion={reducedMotion} {...(onReady ? { onReady } : {})} />;

  return <ModelSlot source={ASSET_MANIFEST.rawMango.source} procedural={procedural} glb={glb} />;
}
