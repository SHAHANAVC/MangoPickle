/**
 * Central mutable animation state outside React.
 *
 * GSAP timelines mutate these objects directly and R3F reads them every frame
 * inside `useFrame`, keeping React out of the render loop and ensuring
 * deterministic forward/backward scroll scrubbing.
 */

export interface MangoPose {
  x: number;
  y: number;
  z: number;
  scale: number;
  spin: number;
  tilt: number;
  roll: number;
  squashX: number;
  squashY: number;
  squashZ: number;
  peel: number;
  /** Kept for backward compatibility; mirrors `introOffset.burst` during intro. */
  burst: number;
  burstX: number;
  burstY: number;
}

export interface IntroOffset {
  /** Blend factor 1 -> 0 so early scrolling gracefully yields intro motion. */
  weight: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  spin: number;
  tilt: number;
  roll: number;
  squashX: number;
  squashY: number;
  squashZ: number;
  /** Salt & spice impact splash progress: 0 = unstarted, 0..1 = active, 1 = settled. */
  burst: number;
  burstX: number;
  burstY: number;
}

export interface CameraRigState {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
}

export interface LightRigState {
  keyIntensity: number;
  rimIntensity: number;
  spotIntensity: number;
  envIntensity: number;
  shadowOpacity: number;
}

export interface CutStageState {
  /** 0 = whole/peeled mango visible, >0 = cut assembly active (Phase 4). */
  active: number;
  bladeProgress: number;
  split: number;
  seedDrop: number;
}

export interface JarStageState {
  visible: number;
  x: number;
  y: number;
  scale: number;
  spin: number;
  oilLevel: number;
  splash: number;
  lidProgress: number;
  labelOpacity: number;
}

export interface ChunksStageState {
  drop: number;
  glaze: number;
}

/**
 * Canonical resting pose of the raw mango after landing on the spice table.
 * Both the intro settle point and `ScrollTrigger` timeline start (t = 0) anchor here
 * so intro and scroll never fight or jump.
 */
export const REST_MANGO_POSE: Readonly<MangoPose> = {
  x: 0,
  y: -1.16,
  z: 0,
  scale: 0.56,
  spin: 0.2,
  tilt: -1.42,
  roll: 0.14,
  squashX: 1,
  squashY: 1,
  squashZ: 1,
  peel: 0,
  burst: 0,
  burstX: 0,
  burstY: -1.62,
};

export const REST_CAMERA_STATE: Readonly<CameraRigState> = {
  x: 0,
  y: 0,
  z: 6,
  lookX: 0,
  lookY: 0,
  lookZ: 0,
  fov: 35,
};

export const REST_LIGHT_STATE: Readonly<LightRigState> = {
  keyIntensity: 2.5,
  rimIntensity: 1.25,
  spotIntensity: 28,
  envIntensity: 0.85,
  shadowOpacity: 0.42,
};

export const mango: MangoPose = { ...REST_MANGO_POSE };

export const introOffset: IntroOffset = {
  weight: 1,
  x: 0.22,
  y: 4.15,
  z: 0,
  scale: -0.1,
  spin: -Math.PI * 2,
  tilt: 1.9,
  roll: -0.45,
  squashX: 0,
  squashY: 0,
  squashZ: 0,
  burst: 0,
  burstX: 0,
  burstY: -1.62,
};

export const cameraState: CameraRigState = { ...REST_CAMERA_STATE };
export const lightState: LightRigState = { ...REST_LIGHT_STATE };

export const storyStage = {
  /** Normalized scroll progress across the pinned hero sequence (0..1). */
  progress: 0,
  /** Current narrative chapter index (0 = Hero, 1 = Center, 2 = Peel, 3+ = Phase 4). */
  chapter: 0,
};

/** Reserved Phase 4 channels (kept dormant at 0 until Phase 4 activation). */
export const cutState: CutStageState = {
  active: 0,
  bladeProgress: 0,
  split: 0,
  seedDrop: 0,
};

export const jarState: JarStageState = {
  visible: 0,
  x: 0,
  y: -3.6,
  scale: 1,
  spin: -0.32,
  oilLevel: 0.42,
  splash: 0,
  lidProgress: 0,
  labelOpacity: 0,
};

export const chunksState: ChunksStageState = {
  drop: 0,
  glaze: 0,
};

/** Reset all mutable pose stores deterministically (e.g., on GSAP context init or reduced-motion). */
export function resetStoryState(settledIntro = false): void {
  Object.assign(mango, REST_MANGO_POSE);
  Object.assign(cameraState, REST_CAMERA_STATE);
  Object.assign(lightState, REST_LIGHT_STATE);
  Object.assign(storyStage, { progress: 0, chapter: 0 });
  Object.assign(cutState, { active: 0, bladeProgress: 0, split: 0, seedDrop: 0 });
  Object.assign(jarState, {
    visible: 0,
    x: 0,
    y: -3.6,
    scale: 1,
    spin: -0.32,
    oilLevel: 0.42,
    splash: 0,
    lidProgress: 0,
    labelOpacity: 0,
  });
  Object.assign(chunksState, { drop: 0, glaze: 0 });

  if (settledIntro) {
    Object.assign(introOffset, {
      weight: 0,
      x: 0,
      y: 0,
      z: 0,
      scale: 0,
      spin: 0,
      tilt: 0,
      roll: 0,
      squashX: 0,
      squashY: 0,
      squashZ: 0,
      burst: 1,
      burstX: REST_MANGO_POSE.burstX,
      burstY: REST_MANGO_POSE.burstY,
    });
  } else {
    Object.assign(introOffset, {
      weight: 1,
      x: 0.22,
      y: 4.15,
      z: 0,
      scale: -0.1,
      spin: -Math.PI * 2,
      tilt: 1.9,
      roll: -0.45,
      squashX: 0,
      squashY: 0,
      squashZ: 0,
      burst: 0,
      burstX: REST_MANGO_POSE.burstX,
      burstY: REST_MANGO_POSE.burstY,
    });
  }
}
