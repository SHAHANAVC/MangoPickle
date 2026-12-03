import * as THREE from "three";

/**
 * Deterministically scrubs a Three.js `AnimationMixer` to a normalized `0..1`
 * progress value so Blender-baked `AnimationClip`s play smoothly forward AND backward
 * under GSAP ScrollTrigger scrub.
 */
export function scrubClipAtProgress(
  mixer: THREE.AnimationMixer,
  action: THREE.AnimationAction,
  progress: number,
): void {
  const duration = action.getClip().duration;
  if (duration <= 0) return;
  const clamped = THREE.MathUtils.clamp(progress, 0, 1);
  const targetTime = Math.min(clamped * duration, Math.max(0, duration - 1e-4));
  action.enabled = true;
  action.paused = false;
  mixer.setTime(targetTime);
}
