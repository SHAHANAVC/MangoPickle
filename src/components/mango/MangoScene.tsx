import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { cameraState, cutState, jarState, lightState, storyStage } from "./mangoState";
import { MangoCutRig } from "./rigs/MangoCutRig";
import { MangoRig } from "./rigs/MangoRig";
import { PickleJarRig } from "./rigs/PickleJarRig";
import { SaltBurst } from "./SaltBurst";

export interface MangoSceneProps {
  reducedMotion?: boolean;
  onReady?: () => void;
}

const _lookTarget = new THREE.Vector3();

interface SceneRigControllerProps {
  phase4Mounted: boolean;
  onRequestPhase4: () => void;
}

function SceneRigController({ phase4Mounted, onRequestPhase4 }: SceneRigControllerProps) {
  const { camera } = useThree();
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const shadowMatRef = useRef<THREE.ShadowMaterial>(null);
  const requestedRef = useRef(false);

  useFrame(() => {
    camera.position.set(cameraState.x, cameraState.y, cameraState.z);
    _lookTarget.set(cameraState.lookX, cameraState.lookY, cameraState.lookZ);
    camera.lookAt(_lookTarget);

    if (
      camera instanceof THREE.PerspectiveCamera &&
      Math.abs(camera.fov - cameraState.fov) > 0.05
    ) {
      camera.fov = cameraState.fov;
      camera.updateProjectionMatrix();
    }

    if (keyLightRef.current) keyLightRef.current.intensity = lightState.keyIntensity;
    if (rimLightRef.current) rimLightRef.current.intensity = lightState.rimIntensity;
    if (spotLightRef.current) spotLightRef.current.intensity = lightState.spotIntensity;
    if (shadowMatRef.current) shadowMatRef.current.opacity = lightState.shadowOpacity;

    if (
      !phase4Mounted &&
      !requestedRef.current &&
      (storyStage.progress > 0.14 || cutState.active > 0 || jarState.visible > 0)
    ) {
      requestedRef.current = true;
      onRequestPhase4();
    }
  });

  return (
    <>
      <ambientLight intensity={0.22} />

      <directionalLight
        ref={keyLightRef}
        position={[3.2, 5.2, 4.2]}
        intensity={lightState.keyIntensity}
        color="#fff0d2"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0006}
      />

      <directionalLight
        ref={rimLightRef}
        position={[-4.8, 1.4, -2.4]}
        intensity={lightState.rimIntensity}
        color="#ffb36b"
      />

      <spotLight
        ref={spotLightRef}
        position={[0, 5.8, 2.2]}
        angle={0.44}
        penumbra={1}
        intensity={lightState.spotIntensity}
        color="#ffe6b8"
      />

      <mesh position={[0, -1.72, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <shadowMaterial
          ref={shadowMatRef}
          transparent
          opacity={lightState.shadowOpacity}
          color="#0c0502"
        />
      </mesh>
    </>
  );
}

export default function MangoScene({ reducedMotion = false, onReady }: MangoSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase4Mounted, setPhase4Mounted] = useState(reducedMotion);

  // Defer Phase 4 rigs (20 chunks + glass jar + spices) until browser idle so hero loads fast
  useEffect(() => {
    if (phase4Mounted) return;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setPhase4Mounted(true), { timeout: 1400 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => setPhase4Mounted(true), 800);
    return () => window.clearTimeout(timer);
  }, [phase4Mounted]);

  const handleRigReady = useCallback(() => {
    const heroScreen = containerRef.current?.parentElement;
    heroScreen?.setAttribute("data-scene-ready", "true");
    onReady?.();
  }, [onReady]);

  const handleRequestPhase4 = useCallback(() => {
    setPhase4Mounted(true);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      el?.parentElement?.removeAttribute("data-scene-ready");
    };
  }, []);

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        shadows
        camera={{ position: [0, 0, 6], fov: 35 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <SceneRigController phase4Mounted={phase4Mounted} onRequestPhase4={handleRequestPhase4} />

        {/* resolution=64 & frames=1 keeps PMREM environment bake lightweight on Intel iGPU */}
        <Environment resolution={64} frames={1}>
          <Lightformer intensity={2.1} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer
            intensity={1.35}
            color="#ffb36b"
            position={[-5, 1.2, -1]}
            rotation-y={Math.PI / 2}
            scale={[18, 1.4, 1]}
          />
          <Lightformer
            intensity={0.95}
            color="#fff1d6"
            position={[5, 0.2, 2]}
            rotation-y={-Math.PI / 2}
            scale={[10, 2.2, 1]}
          />
        </Environment>

        <MangoRig reducedMotion={reducedMotion} onReady={handleRigReady} />
        {phase4Mounted && (
          <>
            <MangoCutRig />
            <PickleJarRig />
          </>
        )}
        <SaltBurst />
      </Canvas>
    </div>
  );
}
