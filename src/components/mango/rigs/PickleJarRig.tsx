import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ASSET_MANIFEST } from "../assets/assetRegistry";
import { scrubClipAtProgress } from "../assets/animationUtils";
import { ModelSlot } from "../assets/GlbModelSlot";
import { jarState } from "../mangoState";
import {
  buildJarLidGeometry,
  buildJarOilGeometry,
  buildJarSpiceMatrices,
  buildPickleJarGeometry,
} from "../procedural/phase4Geometry";
import { createPhase4Textures } from "../procedural/phase4Textures";

function ProceduralJarRig() {
  const rootRef = useRef<THREE.Group>(null);
  const oilRef = useRef<THREE.Mesh>(null);
  const meniscusRef = useRef<THREE.Mesh>(null);
  const lidRef = useRef<THREE.Group>(null);
  const labelMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const mustardMeshRef = useRef<THREE.InstancedMesh>(null);
  const fenugreekMeshRef = useRef<THREE.InstancedMesh>(null);
  const chilliMeshRef = useRef<THREE.InstancedMesh>(null);
  const spiceGroupRef = useRef<THREE.Group>(null);

  const assets = useMemo(() => {
    const tex = createPhase4Textures();
    const jarGeo = buildPickleJarGeometry();
    const lidGeo = buildJarLidGeometry();
    const oilGeo = buildJarOilGeometry();
    const spiceData = buildJarSpiceMatrices();

    const meniscusGeo = new THREE.TorusGeometry(0.615, 0.012, 10, 36);
    meniscusGeo.rotateX(Math.PI / 2);

    // Front curved label wrapping ~112 degrees facing +Z camera
    const labelGeo = new THREE.CylinderGeometry(0.706, 0.706, 0.96, 32, 1, true, -0.98, 1.96);

    const mustardGeo = new THREE.SphereGeometry(1, 8, 6);
    const fenugreekGeo = new THREE.BoxGeometry(1.2, 0.75, 0.9);
    const chilliGeo = new THREE.PlaneGeometry(1.3, 0.85);

    // Crystal-clear Fresnel studio glass: transparent center, crisp specular edge rim
    const glassOuterMat = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.14,
      roughness: 0.03,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 2.4,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    glassOuterMat.customProgramCacheKey = () => "aamrasa-fresnel-glass-v1";
    glassOuterMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float glassFresnel = pow(1.0 - saturate(abs(dot(normal, geometryViewDir))), 2.35);
         diffuseColor.a = mix(0.06, 0.76, glassFresnel);
         outgoingLight += vec3(0.96, 0.95, 0.9) * glassFresnel * 0.26;
         #include <opaque_fragment>`,
      );
    };

    const glassInnerMat = new THREE.MeshPhysicalMaterial({
      color: "#eef4ef",
      transparent: true,
      opacity: 0.08,
      roughness: 0.06,
      clearcoat: 0.8,
      depthWrite: false,
      side: THREE.BackSide,
    });

    // Rich deep amber-crimson cold-pressed mustard & chilli oil
    const oilMat = new THREE.MeshPhysicalMaterial({
      color: "#c85b06",
      emissive: "#5c2000",
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.38,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });

    const meniscusMat = new THREE.MeshStandardMaterial({
      color: "#e69a28",
      emissive: "#783200",
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      depthWrite: false,
    });

    const lidMat = new THREE.MeshStandardMaterial({
      color: "#b8893c",
      roughness: 0.26,
      metalness: 0.88,
      envMapIntensity: 1.4,
    });

    const lidRimMat = new THREE.MeshStandardMaterial({
      color: "#1f1510",
      roughness: 0.45,
      metalness: 0.35,
    });

    const mustardMat = new THREE.MeshStandardMaterial({ color: "#2b1910", roughness: 0.55 });
    const fenugreekMat = new THREE.MeshStandardMaterial({ color: "#c9923a", roughness: 0.6 });
    const chilliMat = new THREE.MeshStandardMaterial({
      color: "#a82411",
      roughness: 0.5,
      side: THREE.DoubleSide,
    });

    return {
      tex,
      jarGeo,
      lidGeo,
      oilGeo,
      meniscusGeo,
      labelGeo,
      mustardGeo,
      fenugreekGeo,
      chilliGeo,
      spiceData,
      glassOuterMat,
      glassInnerMat,
      oilMat,
      meniscusMat,
      lidMat,
      lidRimMat,
      mustardMat,
      fenugreekMat,
      chilliMat,
    };
  }, []);

  useEffect(() => {
    const setMatrices = (mesh: THREE.InstancedMesh | null, matrices: THREE.Matrix4[]) => {
      if (!mesh) return;
      matrices.forEach((mat, i) => mesh.setMatrixAt(i, mat));
      mesh.instanceMatrix.needsUpdate = true;
    };
    setMatrices(mustardMeshRef.current, assets.spiceData.mustardMatrices);
    setMatrices(fenugreekMeshRef.current, assets.spiceData.fenugreekMatrices);
    setMatrices(chilliMeshRef.current, assets.spiceData.chilliMatrices);
  }, [assets]);

  useEffect(() => {
    return () => {
      assets.jarGeo.dispose();
      assets.lidGeo.dispose();
      assets.oilGeo.dispose();
      assets.meniscusGeo.dispose();
      assets.labelGeo.dispose();
      assets.mustardGeo.dispose();
      assets.fenugreekGeo.dispose();
      assets.chilliGeo.dispose();
      assets.glassOuterMat.dispose();
      assets.glassInnerMat.dispose();
      assets.oilMat.dispose();
      assets.meniscusMat.dispose();
      assets.lidMat.dispose();
      assets.lidRimMat.dispose();
      assets.mustardMat.dispose();
      assets.fenugreekMat.dispose();
      assets.chilliMat.dispose();
      assets.tex.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const root = rootRef.current;
    if (!root) return;

    root.visible = jarState.visible > 0.005;
    if (!root.visible) return;

    root.position.set(jarState.x, jarState.y, 0);
    root.scale.setScalar(jarState.scale);
    root.rotation.set(0, jarState.spin, 0);

    const level = THREE.MathUtils.clamp(jarState.oilLevel, 0.18, 0.92);
    const oilBaseY = -0.9;

    // Contoured golden-amber oil rises smoothly as chunks enter
    const oil = oilRef.current;
    if (oil) {
      oil.position.y = oilBaseY;
      oil.scale.set(1, level, 1);
    }

    // Spices stay strictly submerged inside the current oil height (`level`)
    if (spiceGroupRef.current) {
      spiceGroupRef.current.position.y = oilBaseY;
      spiceGroupRef.current.scale.set(1, level, 1);
      spiceGroupRef.current.rotation.y = jarState.splash * 0.45;
    }

    // Glossy oil meniscus rim at top of liquid surface
    const meniscus = meniscusRef.current;
    if (meniscus) {
      const topY = oilBaseY + 1.25 * level;
      const pulse = Math.sin(jarState.splash * Math.PI) * 0.04;
      meniscus.position.y = topY;
      meniscus.scale.setScalar(1 + pulse);
    }

    // Brushed brass lid descends and twists onto the threaded glass neck
    const lid = lidRef.current;
    if (lid) {
      const lp = jarState.lidProgress;
      lid.visible = lp > 0.005;
      if (lid.visible) {
        const eased = lp * lp * (3 - 2 * lp);
        const descend = THREE.MathUtils.lerp(2.25, 0.98, Math.min(eased / 0.65, 1));
        const screwPhase = Math.max(0, (eased - 0.58) / 0.42);
        const seatOffset = screwPhase * -0.055;
        lid.position.set(0, descend + seatOffset, 0);
        lid.rotation.y = screwPhase * Math.PI * 2;
      }
    }

    if (labelMatRef.current) {
      labelMatRef.current.opacity = jarState.labelOpacity;
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* Spices strictly contained inside current oil height */}
      <group ref={spiceGroupRef}>
        <instancedMesh
          ref={mustardMeshRef}
          args={[assets.mustardGeo, assets.mustardMat, assets.spiceData.mustardMatrices.length]}
          renderOrder={2}
        />
        <instancedMesh
          ref={fenugreekMeshRef}
          args={[
            assets.fenugreekGeo,
            assets.fenugreekMat,
            assets.spiceData.fenugreekMatrices.length,
          ]}
          renderOrder={2}
        />
        <instancedMesh
          ref={chilliMeshRef}
          args={[assets.chilliGeo, assets.chilliMat, assets.spiceData.chilliMatrices.length]}
          renderOrder={2}
        />
      </group>

      {/* Golden-crimson cold-pressed mustard oil + meniscus */}
      <mesh ref={oilRef} geometry={assets.oilGeo} material={assets.oilMat} renderOrder={3} />
      <mesh
        ref={meniscusRef}
        geometry={assets.meniscusGeo}
        material={assets.meniscusMat}
        renderOrder={3}
      />

      {/* Crystal Fresnel glass walls */}
      <mesh geometry={assets.jarGeo} material={assets.glassInnerMat} renderOrder={4} />
      <mesh
        geometry={assets.jarGeo}
        material={assets.glassOuterMat}
        renderOrder={5}
        receiveShadow
      />

      {/* Heritage Aamrasa front label */}
      <mesh geometry={assets.labelGeo} position={[0, -0.14, 0]} renderOrder={6}>
        <meshStandardMaterial
          ref={labelMatRef}
          map={assets.tex.jarLabelAlbedo}
          roughness={0.58}
          metalness={0.08}
          transparent
          opacity={0}
        />
      </mesh>

      {/* Screw-top brushed brass & dark collar lid */}
      <group ref={lidRef} position={[0, 2.25, 0]} visible={false}>
        <mesh geometry={assets.lidGeo} material={assets.lidMat} castShadow />
        <mesh position={[0, -0.125, 0]} rotation={[Math.PI / 2, 0, 0]} material={assets.lidRimMat}>
          <torusGeometry args={[0.605, 0.016, 8, 36]} />
        </mesh>
      </group>
    </group>
  );
}

function GlbJarRig() {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(ASSET_MANIFEST.pickleJar.glbUrl);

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
    group.visible = jarState.visible > 0.005;
    if (!group.visible) return;
    group.position.set(jarState.x, jarState.y, 0);
    group.scale.setScalar(jarState.scale);
    group.rotation.set(0, jarState.spin, 0);
    if (mixerSetup.action) {
      scrubClipAtProgress(mixerSetup.mixer, mixerSetup.action, jarState.lidProgress);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={cloned} />
    </group>
  );
}

export function PickleJarRig() {
  return (
    <ModelSlot
      source={ASSET_MANIFEST.pickleJar.source}
      procedural={<ProceduralJarRig />}
      glb={<GlbJarRig />}
    />
  );
}
