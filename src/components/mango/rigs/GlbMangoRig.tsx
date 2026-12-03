import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ASSET_MANIFEST, type MangoRigContractProps } from "../assets/assetRegistry";
import { scrubClipAtProgress } from "../assets/animationUtils";
import { cutState, introOffset, mango } from "../mangoState";

export interface GlbMangoRigProps extends MangoRigContractProps {
  reducedMotion?: boolean;
}

/**
 * Blender `.glb` adapter for the hero raw mango.
 *
 * Expects a Draco/standard `.glb` at `ASSET_MANIFEST.rawMango.glbUrl` containing
 * a peel `AnimationClip` named `ASSET_MANIFEST.rawMango.expectedClipName` (default `PeelAction`).
 * Scrubs cleanly forward & backward via GSAP-mutated `mangoState`.
 */
export function GlbMangoRig({ reducedMotion = false, onReady }: GlbMangoRigProps) {
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(ASSET_MANIFEST.rawMango.glbUrl);

  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const mixerSetup = useMemo(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    const targetName = ASSET_MANIFEST.rawMango.expectedClipName;
    const clip = animations.find((c) => c.name === targetName) ?? animations[0] ?? null;
    const action = clip ? mixer.clipAction(clip) : null;
    if (action) {
      action.play();
    }
    return { mixer, action };
  }, [cloned, animations]);

  useEffect(() => {
    onReady?.();
    return () => {
      mixerSetup.mixer.stopAllAction();
    };
  }, [mixerSetup, onReady]);

  useFrame(({ clock }) => {
    const group = rootRef.current;
    if (!group) return;

    group.visible = cutState.active <= 0.001;
    if (!group.visible) return;

    const w = introOffset.weight;
    const px = mango.x + introOffset.x * w;
    const py = mango.y + introOffset.y * w;
    const pz = mango.z + introOffset.z * w;
    const baseScale = mango.scale + introOffset.scale * w;

    const sx = baseScale * (mango.squashX + introOffset.squashX * w);
    const sy = baseScale * (mango.squashY + introOffset.squashY * w);
    const sz = baseScale * (mango.squashZ + introOffset.squashZ * w);

    const breathe = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.55) * 0.022;
    group.position.set(px, py, pz);
    group.scale.set(sx, sy, sz);
    group.rotation.set(
      mango.roll + introOffset.roll * w + breathe,
      0,
      mango.tilt + introOffset.tilt * w,
    );
    if (spinRef.current) {
      spinRef.current.rotation.y = mango.spin + introOffset.spin * w;
    }

    if (mixerSetup.action) {
      scrubClipAtProgress(mixerSetup.mixer, mixerSetup.action, mango.peel);
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={spinRef}>
        <primitive object={cloned} />
      </group>
    </group>
  );
}
