import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ASSET_MANIFEST } from "../assets/assetRegistry";
import { scrubClipAtProgress } from "../assets/animationUtils";
import { ModelSlot } from "../assets/GlbModelSlot";
import { chunksState, cutState, jarState, mango } from "../mangoState";
import { createMangoTextures } from "../procedural/mangoTextures";
import { buildMangoChunks, buildMangoSeedGeometry } from "../procedural/phase4Geometry";
import { createPhase4Textures } from "../procedural/phase4Textures";

const _mangoOrigin = new THREE.Vector3();
const _mangoRot = new THREE.Euler();
const _mangoQuat = new THREE.Quaternion();
const _localPos = new THREE.Vector3();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _arcPos = new THREE.Vector3();
const _jarRot = new THREE.Euler();
const _jarQuat = new THREE.Quaternion();
const _slotOffset = new THREE.Vector3();
const _splitQuat = new THREE.Quaternion();
const _dropQuat = new THREE.Quaternion();
const _curQuat = new THREE.Quaternion();

const RAW_OUTER_TINT = new THREE.Color("#ffffff");
const RAW_CUT_TINT = new THREE.Color("#ffffff");
const PICKLED_OUTER_TINT = new THREE.Color("#e0992a");
const PICKLED_CUT_TINT = new THREE.Color("#e4a538");

function ProceduralMangoCutRig() {
  const rootRef = useRef<THREE.Group>(null);
  const seedRef = useRef<THREE.Mesh>(null);
  const chunkRefs = useRef<(THREE.Mesh | null)[]>([]);

  const assets = useMemo(() => {
    const mangoTex = createMangoTextures();
    const phase4Tex = createPhase4Textures();
    const chunks = buildMangoChunks();
    const seedGeo = buildMangoSeedGeometry();

    const seedMat = new THREE.MeshStandardMaterial({
      map: phase4Tex.seedAlbedo,
      roughness: 0.85,
    });

    // Each chunk has lightweight material instances sharing the same compiled WebGLProgram
    // so individual wedges glaze golden the moment they enter the mustard oil.
    const chunkMaterials = chunks.map(() => {
      const outer = new THREE.MeshPhysicalMaterial({
        map: mangoTex.fleshAlbedo,
        bumpMap: mangoTex.fleshBump,
        bumpScale: 0.016,
        roughness: 0.44,
        clearcoat: 0.25,
        clearcoatRoughness: 0.34,
      });
      const cut = new THREE.MeshPhysicalMaterial({
        map: phase4Tex.cutFleshAlbedo,
        bumpMap: mangoTex.fleshBump,
        bumpScale: 0.01,
        roughness: 0.36,
        clearcoat: 0.38,
        clearcoatRoughness: 0.26,
      });
      return { outer, cut, pair: [outer, cut] };
    });

    return { mangoTex, phase4Tex, chunks, seedGeo, seedMat, chunkMaterials };
  }, []);

  useEffect(() => {
    return () => {
      assets.chunks.forEach((c) => c.geo.dispose());
      assets.seedGeo.dispose();
      assets.seedMat.dispose();
      assets.chunkMaterials.forEach((m) => {
        m.outer.dispose();
        m.cut.dispose();
      });
      assets.mangoTex.dispose();
      assets.phase4Tex.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const root = rootRef.current;
    if (!root) return;

    root.visible = cutState.active > 0.001;
    if (!root.visible) return;

    const split = cutState.split;
    const drop = chunksState.drop;
    const seedDrop = cutState.seedDrop;

    // Mango assembly world transform right at the slice stage
    _mangoOrigin.set(mango.x, mango.y, mango.z);
    _mangoRot.set(mango.roll, mango.spin, mango.tilt);
    _mangoQuat.setFromEuler(_mangoRot);

    // Fibrous central seed (`gutli`) drops away gracefully during slice separation
    const seedMesh = seedRef.current;
    if (seedMesh) {
      seedMesh.visible = seedDrop < 0.995;
      if (seedMesh.visible) {
        seedMesh.position.set(
          mango.x - seedDrop * 0.15,
          mango.y - seedDrop * seedDrop * 3.4,
          mango.z + seedDrop * 0.1,
        );
        seedMesh.quaternion.copy(_mangoQuat);
        seedMesh.rotateZ(seedDrop * 0.45);
        seedMesh.scale.setScalar(mango.scale * (1 - seedDrop * 0.2));
      }
    }

    // Jar target frame & mouth control point
    _jarRot.set(0, jarState.spin, 0);
    _jarQuat.setFromEuler(_jarRot);
    const mouthY = jarState.y + 1.38 * jarState.scale;
    _p1.set(jarState.x, mouthY, 0.02);

    for (let i = 0; i < assets.chunks.length; i++) {
      const chunk = assets.chunks[i];
      const mesh = chunkRefs.current[i];
      const mats = assets.chunkMaterials[i];
      if (!chunk || !mesh || !mats) continue;

      // Suspended split world pose (`P0`)
      _localPos.copy(chunk.origin).addScaledVector(chunk.explodeOffset, split);
      _localPos.multiplyScalar(mango.scale).applyQuaternion(_mangoQuat);
      _p0.copy(_mangoOrigin).add(_localPos);

      // Staggered fall progress into jar (`t_k`) across 20 pieces
      const rawT = THREE.MathUtils.clamp((drop - chunk.staggerOrder * 0.024) / 0.52, 0, 1);
      const t = rawT * rawT * (3 - 2 * rawT);

      // Packed jar world pose (`P2`) rotating together with jar spin
      _slotOffset.copy(chunk.jarSlot).multiplyScalar(jarState.scale).applyQuaternion(_jarQuat);
      _p2.set(jarState.x + _slotOffset.x, jarState.y + _slotOffset.y, _slotOffset.z);

      if (t <= 0.0001) {
        mesh.position.copy(_p0);
      } else {
        // Quadratic Bezier arc passing smoothly through open jar neck (`P1`) into jar bed (`P2`)
        const inv = 1 - t;
        _arcPos
          .set(0, 0, 0)
          .addScaledVector(_p0, inv * inv)
          .addScaledVector(_p1, 2 * inv * t)
          .addScaledVector(_p2, t * t);
        mesh.position.copy(_arcPos);
      }

      // Orientation interpolation from slice tumble -> packed jar rest
      _splitQuat.setFromEuler(chunk.explodeRotation);
      _splitQuat.premultiply(_mangoQuat);
      // Slight mid-air flip during fall
      _dropQuat.setFromEuler(chunk.jarRotation).premultiply(_jarQuat);
      _curQuat.slerpQuaternions(_splitQuat, _dropQuat, t);
      if (t > 0 && t < 1) {
        _curQuat.multiply(
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler(t * Math.PI * 1.2, t * Math.PI * 0.8, 0),
          ),
        );
      }
      mesh.quaternion.copy(_curQuat);

      // Uniformly fit pickle pieces comfortably inside the glass bottle scale
      const chunkScale = THREE.MathUtils.lerp(mango.scale, jarState.scale * 0.66, t);
      mesh.scale.setScalar(chunkScale);

      // Progressive golden mustard-oil & spice glaze once submerged
      const submerge = THREE.MathUtils.clamp((t - 0.66) / 0.3, 0, 1);
      const glaze = Math.max(submerge, chunksState.glaze * submerge);
      mats.outer.color.lerpColors(RAW_OUTER_TINT, PICKLED_OUTER_TINT, glaze);
      mats.cut.color.lerpColors(RAW_CUT_TINT, PICKLED_CUT_TINT, glaze);
      mats.outer.roughness = THREE.MathUtils.lerp(0.44, 0.22, glaze);
      mats.cut.roughness = THREE.MathUtils.lerp(0.36, 0.18, glaze);
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      <mesh
        ref={seedRef}
        geometry={assets.seedGeo}
        material={assets.seedMat}
        castShadow
        receiveShadow
      />
      {assets.chunks.map((chunk, i) => {
        const mats = assets.chunkMaterials[i];
        if (!mats) return null;
        return (
          <mesh
            key={chunk.id}
            ref={(el) => {
              chunkRefs.current[i] = el;
            }}
            geometry={chunk.geo}
            material={mats.pair}
            renderOrder={1}
            castShadow
            receiveShadow
          />
        );
      })}
    </group>
  );
}

function GlbMangoCutRig() {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(ASSET_MANIFEST.cutAssembly.glbUrl);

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
    group.visible = cutState.active > 0.001;
    if (!group.visible) return;

    group.position.set(mango.x, mango.y, mango.z);
    group.rotation.set(mango.roll, mango.spin, mango.tilt);
    group.scale.setScalar(mango.scale);
    if (mixerSetup.action) {
      const combined = THREE.MathUtils.clamp(cutState.split * 0.4 + chunksState.drop * 0.6, 0, 1);
      scrubClipAtProgress(mixerSetup.mixer, mixerSetup.action, combined);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={cloned} />
    </group>
  );
}

export function MangoCutRig() {
  return (
    <ModelSlot
      source={ASSET_MANIFEST.cutAssembly.source}
      procedural={<ProceduralMangoCutRig />}
      glb={<GlbMangoCutRig />}
    />
  );
}
