import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type MangoRigContractProps } from "../assets/assetRegistry";
import {
  FLESH_INSET,
  HEIGHT,
  PEEL_TURNS,
  buildCalyxGeometry,
  buildHelixPeelRibbon,
  buildLeafGeometry,
  buildStemGeometry,
  buildSurface,
  updateHelixPeelRibbon,
} from "../mangoShape";
import { cutState, introOffset, mango } from "../mangoState";
import { createMangoTextures } from "../procedural/mangoTextures";

export interface ProceduralMangoRigProps extends MangoRigContractProps {
  reducedMotion?: boolean;
}

/**
 * Upgraded procedural Konkan raw mango rig with continuous horizontal spiral peeling.
 *
 * Uses a GPU fragment spiral clip (`uPeel` uniform) on the green skin shell paired
 * with a lightweight solidified 3D helical peel ribbon trailing off the active cut line.
 */
export function ProceduralMangoRig({ reducedMotion = false, onReady }: ProceduralMangoRigProps) {
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Group>(null);
  const ribbonRef = useRef<THREE.Mesh>(null);

  const assets = useMemo(() => {
    const tex = createMangoTextures();
    const fleshGeo = buildSurface(0, 1, 0, Math.PI * 2, 52, 72, FLESH_INSET);
    const skinShellGeo = buildSurface(0, 1, 0, Math.PI * 2, 56, 72, 0);
    const ribbon = buildHelixPeelRibbon(44, 5);
    const stemGeo = buildStemGeometry();
    const calyxGeo = buildCalyxGeometry();
    const leafGeo = buildLeafGeometry();

    const peelUniform = { value: 0 };
    const turnsUniform = { value: PEEL_TURNS };

    const skinShellMat = new THREE.MeshPhysicalMaterial({
      map: tex.skinAlbedo,
      bumpMap: tex.skinBump,
      bumpScale: 0.022,
      roughnessMap: tex.skinRoughness,
      roughness: 0.86,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
      side: THREE.FrontSide,
    });

    skinShellMat.customProgramCacheKey = () => "aamrasa-helix-peel-v1";
    skinShellMat.onBeforeCompile = (shader) => {
      shader.uniforms["uPeel"] = peelUniform;
      shader.uniforms["uTurns"] = turnsUniform;

      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "varying vec2 vPeelUv;\nvoid main() {")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvPeelUv = uv;");

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "void main() {",
          "varying vec2 vPeelUv;\nuniform float uPeel;\nuniform float uTurns;\nvoid main() {",
        )
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
          if (uPeel > 0.002) {
            float hCoord = floor((1.0 - vPeelUv.y) * uTurns - vPeelUv.x) + vPeelUv.x;
            if (hCoord < uPeel * uTurns) discard;
          }`,
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          if (uPeel > 0.002) {
            float hEdge = floor((1.0 - vPeelUv.y) * uTurns - vPeelUv.x) + vPeelUv.x;
            float edgeDist = hEdge - uPeel * uTurns;
            float rim = 1.0 - smoothstep(0.0, 0.07, edgeDist);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.84, 0.42), rim * 0.8);
          }`,
        );
    };

    const ribbonOuterMat = new THREE.MeshPhysicalMaterial({
      map: tex.skinAlbedo,
      bumpMap: tex.skinBump,
      bumpScale: 0.022,
      roughnessMap: tex.skinRoughness,
      roughness: 0.86,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
      side: THREE.FrontSide,
    });

    const pithMat = new THREE.MeshPhysicalMaterial({
      map: tex.pithAlbedo,
      roughness: 0.78,
      clearcoat: 0.06,
      side: THREE.FrontSide,
    });

    const fleshMat = new THREE.MeshPhysicalMaterial({
      map: tex.fleshAlbedo,
      bumpMap: tex.fleshBump,
      bumpScale: 0.018,
      roughness: 0.46,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      sheen: 0.25,
      sheenColor: new THREE.Color("#e8ee9a"),
      side: THREE.FrontSide,
    });

    const stemMat = new THREE.MeshStandardMaterial({
      map: tex.stemAlbedo,
      roughness: 0.88,
    });

    const calyxMat = new THREE.MeshStandardMaterial({
      color: "#2f4e16",
      roughness: 0.72,
    });

    const leafMat = new THREE.MeshPhysicalMaterial({
      map: tex.leafAlbedo,
      bumpMap: tex.leafBump,
      bumpScale: 0.018,
      roughness: 0.36,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide,
    });

    return {
      tex,
      fleshGeo,
      skinShellGeo,
      ribbon,
      stemGeo,
      calyxGeo,
      leafGeo,
      peelUniform,
      skinShellMat,
      ribbonMaterials: [ribbonOuterMat, pithMat],
      ribbonOuterMat,
      pithMat,
      fleshMat,
      stemMat,
      calyxMat,
      leafMat,
    };
  }, []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    return () => {
      assets.fleshGeo.dispose();
      assets.skinShellGeo.dispose();
      assets.ribbon.geo.dispose();
      assets.stemGeo.dispose();
      assets.calyxGeo.dispose();
      assets.leafGeo.dispose();
      assets.skinShellMat.dispose();
      assets.ribbonOuterMat.dispose();
      assets.pithMat.dispose();
      assets.fleshMat.dispose();
      assets.stemMat.dispose();
      assets.calyxMat.dispose();
      assets.leafMat.dispose();
      assets.tex.dispose();
    };
  }, [assets]);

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
    const rx = mango.roll + introOffset.roll * w + breathe;
    const ry = mango.spin + introOffset.spin * w;
    const rz = mango.tilt + introOffset.tilt * w;

    group.position.set(px, py, pz);
    group.scale.set(sx, sy, sz);
    group.rotation.set(rx, 0, rz);
    if (spinRef.current) {
      spinRef.current.rotation.y = ry;
    }

    // Stem + leaf crown detaches cleanly as the top turn peels away
    const crown = crownRef.current;
    if (crown) {
      const crownT = THREE.MathUtils.clamp((mango.peel - 0.04) / 0.22, 0, 1);
      const crownSmooth = crownT * crownT * (3 - 2 * crownT);
      crown.visible = crownSmooth < 0.995;
      if (crown.visible) {
        const baseY = HEIGHT * 0.5 - 0.045;
        crown.position.set(
          -0.015 + crownSmooth * 0.22,
          baseY + crownSmooth * 0.34 - crownSmooth * crownSmooth * 1.1,
          crownSmooth * 0.12,
        );
        crown.rotation.set(crownSmooth * 0.7, 0, crownSmooth * -0.85);
        crown.scale.setScalar(1 - crownSmooth * 0.35);
      }
    }

    // Drive GPU horizontal spiral cut + trailing 3D ribbon coil
    assets.peelUniform.value = mango.peel;

    const ribbonMesh = ribbonRef.current;
    if (ribbonMesh) {
      ribbonMesh.visible = mango.peel > 0.002 && mango.peel < 0.996;
      if (ribbonMesh.visible && Math.abs(mango.peel - assets.ribbon.lastPeel) > 0.0005) {
        updateHelixPeelRibbon(assets.ribbon, mango.peel);
        assets.ribbon.lastPeel = mango.peel;
      }
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={spinRef}>
        <mesh geometry={assets.fleshGeo} material={assets.fleshMat} castShadow receiveShadow />
        <mesh geometry={assets.skinShellGeo} material={assets.skinShellMat} receiveShadow />

        <mesh
          ref={ribbonRef}
          geometry={assets.ribbon.geo}
          material={assets.ribbonMaterials}
          visible={false}
          castShadow
          receiveShadow
        />

        <group ref={crownRef} position={[-0.015, HEIGHT * 0.5 - 0.045, 0]}>
          <mesh geometry={assets.calyxGeo} material={assets.calyxMat} castShadow />
          <mesh geometry={assets.stemGeo} material={assets.stemMat} castShadow />
          <mesh
            geometry={assets.leafGeo}
            material={assets.leafMat}
            position={[-0.01, 0.08, 0.02]}
            rotation={[0.25, 0.35, -0.22]}
            castShadow
            receiveShadow
          />
        </group>
      </group>
    </group>
  );
}
