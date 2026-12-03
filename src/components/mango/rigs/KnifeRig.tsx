import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ASSET_MANIFEST } from "../assets/assetRegistry";
import { scrubClipAtProgress } from "../assets/animationUtils";
import { ModelSlot } from "../assets/GlbModelSlot";
import { cutState, mango } from "../mangoState";
import { buildKnifeBladeGeometry } from "../procedural/phase4Geometry";
import { createPhase4Textures } from "../procedural/phase4Textures";

function ProceduralKnifeRig() {
  const groupRef = useRef<THREE.Group>(null);

  const assets = useMemo(() => {
    const tex = createPhase4Textures();
    const bladeGeo = buildKnifeBladeGeometry();
    const bolsterGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.14, 14);
    bolsterGeo.rotateZ(Math.PI / 2);
    const handleGeo = new THREE.BoxGeometry(0.76, 0.125, 0.085);
    const rivetGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.092, 10);
    rivetGeo.rotateX(Math.PI / 2);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: "#e2e7ed",
      bumpMap: tex.steelBump,
      bumpScale: 0.004,
      roughnessMap: tex.steelRoughness,
      roughness: 0.42,
      metalness: 0.92,
      envMapIntensity: 1.45,
    });

    const bolsterMat = new THREE.MeshStandardMaterial({
      color: "#d4af68",
      roughness: 0.28,
      metalness: 0.88,
    });

    const handleMat = new THREE.MeshStandardMaterial({
      map: tex.handleAlbedo,
      roughness: 0.54,
      metalness: 0.08,
    });

    return { tex, bladeGeo, bolsterGeo, handleGeo, rivetGeo, bladeMat, bolsterMat, handleMat };
  }, []);

  useEffect(() => {
    return () => {
      assets.bladeGeo.dispose();
      assets.bolsterGeo.dispose();
      assets.handleGeo.dispose();
      assets.rivetGeo.dispose();
      assets.bladeMat.dispose();
      assets.bolsterMat.dispose();
      assets.handleMat.dispose();
      assets.tex.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;

    const p = cutState.bladeProgress;
    group.visible = p > 0.002 && p < 0.998;
    if (!group.visible) return;

    // Smooth cinematic sweeping draw-slice across the center-poised mango
    const eased = p * p * (3 - 2 * p);
    const x = THREE.MathUtils.lerp(2.9, -2.9, eased) + mango.x;
    const y = THREE.MathUtils.lerp(1.15, -0.35, eased) + mango.y;
    const z = 0.25 + Math.sin(eased * Math.PI) * 0.22;

    group.position.set(x, y, z);
    // Angled sleekly across the fruit, catching studio rim light on the brushed steel
    group.rotation.set(0.32, 0.14 - eased * 0.18, -0.24 - Math.sin(eased * Math.PI) * 0.12);
    group.scale.setScalar(1.05);
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={assets.bladeGeo} material={assets.bladeMat} castShadow />
      <mesh
        position={[0.49, 0.065, 0]}
        geometry={assets.bolsterGeo}
        material={assets.bolsterMat}
        castShadow
      />
      <mesh
        position={[0.92, 0.075, 0]}
        geometry={assets.handleGeo}
        material={assets.handleMat}
        castShadow
      />
      {[0.68, 0.92, 1.15].map((rx) => (
        <mesh
          key={rx}
          position={[rx, 0.075, 0]}
          geometry={assets.rivetGeo}
          material={assets.bolsterMat}
        />
      ))}
    </group>
  );
}

function GlbKnifeRig() {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(ASSET_MANIFEST.knife.glbUrl);

  const cloned = useMemo(() => scene.clone(true), [scene]);
  const mixerSetup = useMemo(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    const clip = animations[0] ?? null;
    const action = clip ? mixer.clipAction(clip) : null;
    if (action) action.play();
    return { mixer, action };
  }, [cloned, animations]);

  useEffect(() => {
    return () => {
      mixerSetup.mixer.stopAllAction();
    };
  }, [mixerSetup]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const p = cutState.bladeProgress;
    group.visible = p > 0.002 && p < 0.998;
    if (!group.visible) return;

    const eased = p * p * (3 - 2 * p);
    group.position.set(
      THREE.MathUtils.lerp(2.9, -2.9, eased) + mango.x,
      THREE.MathUtils.lerp(1.15, -0.35, eased) + mango.y,
      0.25 + Math.sin(eased * Math.PI) * 0.22,
    );
    group.rotation.set(0.32, 0.14 - eased * 0.18, -0.24 - Math.sin(eased * Math.PI) * 0.12);
    if (mixerSetup.action) {
      scrubClipAtProgress(mixerSetup.mixer, mixerSetup.action, p);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={cloned} />
    </group>
  );
}

export function KnifeRig() {
  return (
    <ModelSlot
      source={ASSET_MANIFEST.knife.source}
      procedural={<ProceduralKnifeRig />}
      glb={<GlbKnifeRig />}
    />
  );
}
