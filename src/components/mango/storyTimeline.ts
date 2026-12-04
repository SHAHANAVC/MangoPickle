import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  REST_CAMERA_STATE,
  REST_LIGHT_STATE,
  REST_MANGO_POSE,
  cameraState,
  chunksState,
  cutState,
  introOffset,
  jarState,
  lightState,
  mango,
  resetStoryState,
  storyStage,
} from "./mangoState";

export interface StoryTimelineSetupOptions {
  root: HTMLElement;
  progressBarEl?: HTMLElement | null;
  chapterLabelEl?: HTMLElement | null;
  sceneAlreadyReady?: boolean;
}

export interface StoryTimelineController {
  cleanup: () => void;
  notifySceneReady: () => void;
}

const CHAPTER_NAMES = [
  "I · Raw Harvest",
  "II · Konkan Fruit",
  "III · The Peel",
  "IV · The Cut",
  "V · The Cure",
  "VI · The Jar",
] as const;

/**
 * Registers GSAP intro + ScrollTrigger timelines inside `gsap.matchMedia()`,
 * handling:
 * - Zero conflict between intro drop and ScrollTrigger scrub (additive `introOffset`).
 * - Deterministic forward & backward scrubbing across all stages:
 *   Fall -> Center & Grow -> Horizontal Spiral Peel -> Bite-Sized Split -> Jar Drop & Seal.
 * - Responsive desktop (`>= 768px`) vs mobile (`< 768px`) framing.
 * - `prefers-reduced-motion: reduce` static accessible presentation.
 */
export function setupMangoStory({
  root,
  progressBarEl,
  chapterLabelEl,
  sceneAlreadyReady = false,
}: StoryTimelineSetupOptions): StoryTimelineController {
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();
  let sceneReady = sceneAlreadyReady;
  let triggerIntroDrop: (() => void) | null = null;

  // 1. Reduced motion: static finished jar + readable chapters without scroll-pin motion
  mm.add("(prefers-reduced-motion: reduce)", () => {
    resetStoryState(true);
    Object.assign(mango, {
      x: 0,
      y: 0.05,
      scale: 0.72,
      spin: 0,
      tilt: -0.05,
      roll: 0.04,
      peel: 1,
    });
    Object.assign(cutState, { active: 1, bladeProgress: 0, split: 0, seedDrop: 1 });
    Object.assign(chunksState, { drop: 1, glaze: 1 });
    Object.assign(jarState, {
      visible: 1,
      x: 0,
      y: -0.1,
      scale: 0.94,
      spin: 0,
      oilLevel: 0.72,
      splash: 0,
      lidProgress: 1,
      labelOpacity: 1,
    });
    gsap.set(".hero-word", { yPercent: 0, opacity: 1 });
    gsap.set(".hero-fade", { opacity: 1, y: 0 });
    gsap.set(".spotlight", { opacity: 0.85 });
    gsap.set(
      [
        ".story-ch1",
        ".story-ch1 > *",
        ".story-ch2",
        ".story-ch2 > *",
        ".story-ch3",
        ".story-ch3 > *",
        ".story-ch4",
        ".story-ch4 > *",
        ".story-ch5",
        ".story-ch5 > *",
      ],
      {
        opacity: 1,
        autoAlpha: 1,
        y: 0,
        clearProps: "transform",
      },
    );
    gsap.set(".story-ch5", { pointerEvents: "auto" });
    if (progressBarEl) progressBarEl.style.transform = "scaleX(1)";
    if (chapterLabelEl) chapterLabelEl.textContent = CHAPTER_NAMES[5];
  });

  // 2. Full motion experience: responsive desktop & mobile ScrollTrigger choreography
  mm.add(
    {
      isDesktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      isMobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
    },
    (context) => {
      const isMobile = Boolean(context.conditions?.["isMobile"]);
      const startedMidScroll = window.scrollY > 4;

      resetStoryState(startedMidScroll);

      if (startedMidScroll) {
        gsap.set(".hero-word", { yPercent: 0, opacity: 1 });
        gsap.set(".hero-fade", { opacity: 1, y: 0 });
      } else {
        gsap
          .timeline({ delay: 0.2 })
          .fromTo(
            ".hero-word",
            { yPercent: 110, opacity: 0 },
            { yPercent: 0, opacity: 1, stagger: 0.08, duration: 0.95, ease: "power4.out" },
            0,
          )
          .fromTo(
            ".hero-fade",
            { opacity: 0, y: 16 },
            { opacity: 1, y: 0, duration: 0.85, stagger: 0.12, ease: "power2.out" },
            0.45,
          );
      }

      const introTl = gsap.timeline({
        paused: true,
        onComplete: () => {
          introOffset.weight = 0;
        },
      });

      if (!startedMidScroll) {
        introTl
          .to(introOffset, { y: 0, duration: 1.55, ease: "bounce.out" }, 0)
          .to(introOffset, { x: 0, duration: 1.4, ease: "power2.out" }, 0)
          .to(introOffset, { scale: 0, duration: 1.25, ease: "power2.out" }, 0)
          .to(introOffset, { spin: 0, duration: 1.7, ease: "power2.out" }, 0)
          .to(introOffset, { tilt: 0, roll: 0, duration: 1.35, ease: "power2.out" }, 0)
          .to(
            introOffset,
            {
              squashY: -0.055,
              squashX: 0.036,
              squashZ: 0.036,
              duration: 0.14,
              yoyo: true,
              repeat: 1,
              ease: "power2.out",
            },
            0.55,
          )
          .fromTo(
            introOffset,
            { burst: 0 },
            { burst: 1, duration: 1.45, ease: "power1.out" },
            0.56,
          );

        triggerIntroDrop = () => {
          if (window.scrollY > 4 || introOffset.weight === 0) return;
          if (!introTl.isActive() && introTl.progress() === 0) {
            introTl.play(0);
          }
        };

        if (sceneReady) {
          triggerIntroDrop();
        }
      } else {
        triggerIntroDrop = null;
      }

      gsap.set([".story-ch1", ".story-ch2", ".story-ch3", ".story-ch4", ".story-ch5"], {
        autoAlpha: 0,
        pointerEvents: "none",
      });
      gsap.set(
        [".story-ch1 > *", ".story-ch2 > *", ".story-ch3 > *", ".story-ch4 > *", ".story-ch5 > *"],
        { opacity: 0, y: 34 },
      );

      let lastChapter = -1;

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: ".hero-screen",
          start: "top top",
          end: "+=820%",
          pin: true,
          scrub: 1.05,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            storyStage.progress = self.progress;

            if (self.progress > 0.002 && introOffset.weight > 0) {
              if (introTl.isActive()) {
                introTl.pause();
              }
              gsap.to(introOffset, {
                weight: 0,
                duration: 0.25,
                ease: "power2.out",
                overwrite: "auto",
              });
            }

            if (progressBarEl) {
              progressBarEl.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }

            const p = self.progress;
            const ch = p < 0.16 ? 0 : p < 0.31 ? 1 : p < 0.48 ? 2 : p < 0.67 ? 3 : p < 0.87 ? 4 : 5;
            if (ch !== lastChapter) {
              lastChapter = ch;
              storyStage.chapter = ch;
              if (chapterLabelEl) {
                chapterLabelEl.textContent = CHAPTER_NAMES[ch] ?? CHAPTER_NAMES[0];
              }
            }
          },
        },
      });

      // ── Scene 2 (0.0 -> 1.4): Same mango rises to center and grows ──────────────────────────
      tl.addLabel("scene-center", 0)
        .fromTo(
          ".hero-title",
          { opacity: 1, y: 0 },
          { opacity: 0, y: -76, duration: 0.42, ease: "power2.in" },
          0,
        )
        .fromTo(".scroll-hint", { opacity: 0.9, y: 0 }, { opacity: 0, y: 10, duration: 0.24 }, 0)
        .fromTo(
          ".hero-bg",
          { scale: 1, opacity: 0.7 },
          { scale: 1.1, opacity: 0.13, duration: 1.15 },
          0,
        )
        .fromTo(
          ".spotlight",
          { opacity: 0, xPercent: 0, yPercent: 0 },
          { opacity: 1, duration: 0.9 },
          0.1,
        )
        .fromTo(
          mango,
          {
            x: REST_MANGO_POSE.x,
            y: REST_MANGO_POSE.y,
            z: REST_MANGO_POSE.z,
            scale: REST_MANGO_POSE.scale,
            spin: REST_MANGO_POSE.spin,
            tilt: REST_MANGO_POSE.tilt,
            roll: REST_MANGO_POSE.roll,
            peel: 0,
          },
          {
            x: 0,
            y: 0.03,
            z: 0,
            scale: isMobile ? 0.96 : 1.12,
            spin: Math.PI * 2,
            tilt: -0.06,
            roll: 0.04,
            peel: 0,
            duration: 1.15,
          },
          0,
        )
        .fromTo(
          cameraState,
          { x: REST_CAMERA_STATE.x, y: REST_CAMERA_STATE.y, z: REST_CAMERA_STATE.z },
          { x: 0, y: 0.02, z: isMobile ? 5.25 : 4.9, duration: 1.15 },
          0,
        )
        .fromTo(
          lightState,
          {
            keyIntensity: REST_LIGHT_STATE.keyIntensity,
            rimIntensity: REST_LIGHT_STATE.rimIntensity,
            spotIntensity: REST_LIGHT_STATE.spotIntensity,
            shadowOpacity: REST_LIGHT_STATE.shadowOpacity,
          },
          {
            keyIntensity: 2.75,
            rimIntensity: 2.15,
            spotIntensity: 36,
            shadowOpacity: 0.05,
            duration: 1.1,
          },
          0,
        )

        // ── Scene 3 (1.4 -> 4.0): Move sideways while rotating & horizontal spiral peeling ────
        .addLabel("scene-peel", 1.4)
        .fromTo(
          ".spotlight",
          { xPercent: 0, yPercent: 0 },
          {
            xPercent: isMobile ? 0 : -24,
            yPercent: isMobile ? -18 : 0,
            duration: 1.35,
            immediateRender: false,
          },
          1.4,
        )
        .fromTo(
          mango,
          { x: 0, y: 0.03, scale: isMobile ? 0.96 : 1.12, tilt: -0.06, roll: 0.04 },
          {
            x: isMobile ? 0 : -1.48,
            y: isMobile ? 0.64 : 0.02,
            scale: isMobile ? 0.74 : 0.94,
            tilt: -0.04,
            roll: 0.05,
            duration: 1.35,
            immediateRender: false,
          },
          1.4,
        )
        .fromTo(
          cameraState,
          { x: 0, y: 0.02, z: isMobile ? 5.25 : 4.9 },
          {
            x: isMobile ? 0 : 0.12,
            y: isMobile ? -0.08 : 0,
            z: isMobile ? 5.65 : 5.25,
            duration: 1.35,
            immediateRender: false,
          },
          1.4,
        )
        .fromTo(
          mango,
          { spin: Math.PI * 2 },
          { spin: Math.PI * 5, duration: 2.6, ease: "none", immediateRender: false },
          1.4,
        )
        .fromTo(
          mango,
          { peel: 0 },
          { peel: 0.72, duration: 2.45, ease: "power1.inOut", immediateRender: false },
          1.55,
        )
        .fromTo(
          ".story-ch1",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.04, immediateRender: false },
          1.52,
        )
        .fromTo(
          ".story-ch1 > *",
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.4,
            ease: "power2.out",
            immediateRender: false,
          },
          1.54,
        )
        .fromTo(
          ".story-ch1 > *",
          { opacity: 1, y: 0 },
          {
            opacity: 0,
            y: -22,
            stagger: 0.04,
            duration: 0.3,
            ease: "power2.in",
            immediateRender: false,
          },
          2.65,
        )
        .fromTo(
          ".story-ch1",
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.04, immediateRender: false },
          2.95,
        )
        .fromTo(
          ".story-ch2",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.04, immediateRender: false },
          2.88,
        )
        .fromTo(
          ".story-ch2 > *",
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.4,
            ease: "power2.out",
            immediateRender: false,
          },
          2.9,
        )

        // ── Scene 4A (4.0 -> 5.95): Finish peel, part cleanly into 20 bite-sized cubes ───────
        .addLabel("scene-cut", 4.0)
        .fromTo(
          ".story-ch2 > *",
          { opacity: 1, y: 0 },
          {
            opacity: 0,
            y: -22,
            stagger: 0.04,
            duration: 0.3,
            ease: "power2.in",
            immediateRender: false,
          },
          3.98,
        )
        .fromTo(
          ".story-ch2",
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.04, immediateRender: false },
          4.28,
        )
        .fromTo(
          mango,
          { peel: 0.72 },
          { peel: 1, duration: 0.52, ease: "power1.out", immediateRender: false },
          4.0,
        )
        .fromTo(
          mango,
          {
            x: isMobile ? 0 : -1.48,
            y: isMobile ? 0.64 : 0.02,
            scale: isMobile ? 0.74 : 0.94,
            spin: Math.PI * 5,
            tilt: -0.04,
            roll: 0.05,
          },
          {
            x: isMobile ? 0 : -1.32,
            y: isMobile ? 0.66 : 0.08,
            scale: isMobile ? 0.78 : 0.95,
            spin: Math.PI * 6,
            tilt: -0.02,
            roll: 0.04,
            duration: 0.72,
            immediateRender: false,
          },
          4.0,
        )
        .fromTo(
          ".spotlight",
          { xPercent: isMobile ? 0 : -24, yPercent: isMobile ? -18 : 0 },
          {
            xPercent: isMobile ? 0 : -20,
            yPercent: isMobile ? -14 : 0,
            duration: 0.72,
            immediateRender: false,
          },
          4.0,
        )
        .fromTo(
          cameraState,
          { x: isMobile ? 0 : 0.12, y: isMobile ? -0.08 : 0, z: isMobile ? 5.65 : 5.25 },
          { x: 0, y: 0, z: isMobile ? 5.85 : 5.2, duration: 0.72, immediateRender: false },
          4.0,
        )
        // Chapter III enters immediately as Chapter II exits so side copy is bright during split
        .fromTo(
          ".story-ch3",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.04, immediateRender: false },
          4.32,
        )
        .fromTo(
          ".story-ch3 > *",
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.38,
            ease: "power2.out",
            immediateRender: false,
          },
          4.34,
        )
        .fromTo(
          cutState,
          { active: 0 },
          { active: 1, duration: 0.01, ease: "none", immediateRender: false },
          4.7,
        )
        .fromTo(
          cutState,
          { split: 0 },
          { split: 1, duration: 1.05, ease: "power3.out", immediateRender: false },
          4.72,
        )
        .fromTo(
          cutState,
          { seedDrop: 0 },
          { seedDrop: 1, duration: 0.85, ease: "power2.in", immediateRender: false },
          4.84,
        )

        // ── Scene 4B (5.95 -> 7.95): Jar rises; cubes tumble into mustard oil & spices ──────
        .addLabel("scene-jar-drop", 5.95)
        .fromTo(
          ".story-ch3 > *",
          { opacity: 1, y: 0 },
          {
            opacity: 0,
            y: -22,
            stagger: 0.04,
            duration: 0.3,
            ease: "power2.in",
            immediateRender: false,
          },
          5.92,
        )
        .fromTo(
          ".story-ch3",
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.04, immediateRender: false },
          6.22,
        )
        .fromTo(
          ".story-ch4",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.04, immediateRender: false },
          6.24,
        )
        .fromTo(
          ".story-ch4 > *",
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.38,
            ease: "power2.out",
            immediateRender: false,
          },
          6.26,
        )
        .fromTo(
          mango,
          { x: isMobile ? 0 : -1.32, y: isMobile ? 0.66 : 0.08 },
          {
            x: isMobile ? 0 : -1.28,
            y: isMobile ? 1.15 : 1.06,
            duration: 0.65,
            immediateRender: false,
          },
          5.95,
        )
        .fromTo(
          cameraState,
          { x: 0, y: 0, z: isMobile ? 5.85 : 5.2 },
          {
            x: 0,
            y: isMobile ? -0.08 : -0.06,
            z: isMobile ? 6.45 : 5.85,
            duration: 0.7,
            immediateRender: false,
          },
          5.95,
        )
        .fromTo(
          jarState,
          { visible: 0 },
          { visible: 1, duration: 0.01, ease: "none", immediateRender: false },
          5.95,
        )
        .fromTo(
          jarState,
          {
            x: isMobile ? 0 : -1.28,
            y: -3.6,
            scale: isMobile ? 0.78 : 0.94,
            spin: -0.32,
            oilLevel: 0.42,
            labelOpacity: 0,
          },
          {
            x: isMobile ? 0 : -1.28,
            y: isMobile ? -0.45 : -0.68,
            scale: isMobile ? 0.78 : 0.94,
            spin: -0.32,
            oilLevel: 0.42,
            labelOpacity: 0,
            duration: 0.68,
            ease: "power3.out",
            immediateRender: false,
          },
          5.95,
        )
        .fromTo(
          chunksState,
          { drop: 0 },
          { drop: 1, duration: 1.48, ease: "power1.in", immediateRender: false },
          6.35,
        )
        .fromTo(
          jarState,
          { oilLevel: 0.42 },
          { oilLevel: 0.72, duration: 1.05, ease: "power1.out", immediateRender: false },
          6.75,
        )
        .fromTo(
          jarState,
          { splash: 0 },
          { splash: 1, duration: 1.05, ease: "power1.out", immediateRender: false },
          6.78,
        )
        .fromTo(
          chunksState,
          { glaze: 0 },
          { glaze: 1, duration: 0.95, ease: "power1.inOut", immediateRender: false },
          6.95,
        )

        // ── Scene 4C (7.85 -> 9.0): Lid closes, bottle turns to hero & Discover CTA reveals ──
        .addLabel("scene-seal", 7.85)
        .fromTo(
          ".story-ch4 > *",
          { opacity: 1, y: 0 },
          {
            opacity: 0,
            y: -22,
            stagger: 0.04,
            duration: 0.28,
            ease: "power2.in",
            immediateRender: false,
          },
          7.82,
        )
        .fromTo(
          ".story-ch4",
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.04, immediateRender: false },
          8.1,
        )
        .fromTo(
          jarState,
          { lidProgress: 0 },
          { lidProgress: 1, duration: 0.72, ease: "power2.inOut", immediateRender: false },
          7.85,
        )
        .fromTo(
          jarState,
          {
            x: isMobile ? 0 : -1.28,
            y: isMobile ? -0.45 : -0.68,
            scale: isMobile ? 0.78 : 0.94,
            spin: -0.32,
            labelOpacity: 0,
          },
          {
            x: isMobile ? 0 : -1.32,
            y: isMobile ? 0.44 : -0.1,
            scale: isMobile ? 0.8 : 1.02,
            spin: 0,
            labelOpacity: 1,
            duration: 0.8,
            ease: "power2.inOut",
            immediateRender: false,
          },
          7.9,
        )
        .fromTo(
          ".spotlight",
          { xPercent: isMobile ? 0 : -20, yPercent: isMobile ? -14 : 0 },
          {
            xPercent: isMobile ? 0 : -22,
            yPercent: isMobile ? -18 : 0,
            duration: 0.75,
            immediateRender: false,
          },
          7.9,
        )
        .fromTo(
          lightState,
          { keyIntensity: 2.75, rimIntensity: 2.15, spotIntensity: 36, shadowOpacity: 0.05 },
          {
            keyIntensity: 2.95,
            rimIntensity: 2.35,
            spotIntensity: 42,
            shadowOpacity: isMobile ? 0 : 0.16,
            duration: 0.75,
            immediateRender: false,
          },
          7.9,
        )
        .fromTo(
          ".story-ch5",
          { autoAlpha: 0, pointerEvents: "none" },
          { autoAlpha: 1, pointerEvents: "auto", duration: 0.04, immediateRender: false },
          8.12,
        )
        .fromTo(
          ".story-ch5 > *",
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.45,
            ease: "power2.out",
            immediateRender: false,
          },
          8.14,
        )
        .to({}, { duration: 0.35 }, 8.7);

      return () => {
        introTl.kill();
        tl.kill();
      };
    },
    root,
  );

  return {
    cleanup: () => {
      triggerIntroDrop = null;
      mm.revert();
    },
    notifySceneReady: () => {
      sceneReady = true;
      triggerIntroDrop?.();
    },
  };
}
