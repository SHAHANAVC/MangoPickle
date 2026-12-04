import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { setupMangoStory, type StoryTimelineController } from "@/components/mango/storyTimeline";
import { AamrasaSections } from "@/components/sections/AamrasaSections";
import heroImg from "@/assets/hero-spices.jpg";

const MangoScene = lazy(() => import("@/components/mango/MangoScene"));

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Aamrasa — Hand-crafted Mango Pickle" },
      {
        name: "description",
        content:
          "Sun-ripened raw mangoes, cold-pressed mustard oil and grandmother's spice blend. A cinematic journey into Aamrasa mango pickle.",
      },
      { property: "og:title", content: "Aamrasa — Hand-crafted Mango Pickle" },
      {
        property: "og:description",
        content: "Sun-ripened mangoes, cold-pressed mustard oil and an heirloom spice blend.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const chapterLabelRef = useRef<HTMLSpanElement>(null);
  const storyCtrlRef = useRef<StoryTimelineController | null>(null);
  const sceneReadyRef = useRef(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const handleSceneReady = useCallback(() => {
    sceneReadyRef.current = true;
    storyCtrlRef.current?.notifySceneReady();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);

    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMotionChange);

    if (!rootRef.current) {
      return () => mq.removeEventListener("change", onMotionChange);
    }

    const controller = setupMangoStory({
      root: rootRef.current,
      progressBarEl: progressBarRef.current,
      chapterLabelEl: chapterLabelRef.current,
      sceneAlreadyReady: sceneReadyRef.current,
    });
    storyCtrlRef.current = controller;

    return () => {
      controller.cleanup();
      storyCtrlRef.current = null;
      mq.removeEventListener("change", onMotionChange);
    };
  }, []);

  const handleDiscoverClick = () => {
    document.getElementById("product-details")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div ref={rootRef} className="bg-background text-foreground">
      <main>
        <section className="hero-pin relative">
          <div
            className={
              reducedMotion
                ? "hero-screen relative min-h-screen pb-16"
                : "hero-screen relative h-screen overflow-hidden"
            }
          >
            <img
              src={heroImg}
              alt="Spices on a dark wooden table"
              fetchPriority="high"
              className="hero-bg absolute inset-0 h-full w-full object-cover opacity-70"
            />
            <div className="pointer-events-none absolute inset-0 bg-[image:var(--vignette)]" />

            <header className="hero-fade absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-6 md:px-12">
              <span className="font-display text-2xl tracking-wide text-primary">Aamrasa</span>
              <span className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Est. 1962 · Ratnagiri
              </span>
            </header>

            <div className="hero-title pointer-events-none absolute inset-x-0 top-[14vh] z-0 text-center">
              <p className="hero-fade mb-4 text-xs uppercase tracking-[0.4em] text-primary">
                Hand-crafted mango pickle
              </p>
              <h1 className="font-display text-[15vw] leading-[0.85] md:text-[11vw]">
                {["Raw.", "Bold.", "Aam."].map((w) => (
                  <span key={w} className="inline-block overflow-hidden px-[1vw] align-bottom">
                    <span className="hero-word inline-block">{w}</span>
                  </span>
                ))}
              </h1>
            </div>

            <div className="spotlight pointer-events-none absolute inset-0 z-[5] bg-[image:var(--spotlight)] opacity-0" />

            <div
              className={
                reducedMotion
                  ? "mango-canvas pointer-events-none sticky top-0 z-10 h-screen"
                  : "mango-canvas pointer-events-none absolute inset-0 z-10"
              }
              data-testid="mango-canvas"
              aria-hidden="true"
            >
              <Suspense fallback={null}>
                <MangoScene reducedMotion={reducedMotion} onReady={handleSceneReady} />
              </Suspense>
            </div>

            {/* Mobile legibility scrim when story chapters sit below the 3D subject */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[48vh] bg-gradient-to-t from-background/95 via-background/55 to-transparent md:hidden" />

            {/* Overlapping editorial grid keeps all 4 chapters aligned with zero layout shift */}
            <div
              className={
                reducedMotion
                  ? "relative z-20 mx-auto -mt-[46vh] grid max-w-xl gap-10 px-6 pb-8 md:ml-auto md:mr-[8vw] md:-mt-[82vh] md:w-[36vw] md:px-0"
                  : "pointer-events-none absolute inset-x-6 bottom-12 z-20 grid md:inset-x-auto md:right-[8vw] md:top-1/2 md:bottom-auto md:w-[36vw] md:-translate-y-1/2"
              }
            >
              <article className="story-ch1 col-start-1 row-start-1">
                <p className="text-xs uppercase tracking-[0.4em] text-primary">
                  Chapter I · The Fruit
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight md:mt-4 md:text-6xl">
                  Picked green from the Konkan coast.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:mt-6 md:text-base">
                  Every summer we hand-select firm, tart raw mangoes from family orchards in
                  Ratnagiri — before the sun turns them sweet. Sour, crisp and full of bite: the
                  only mango worthy of the jar.
                </p>
                <div className="mt-6 flex gap-10 md:mt-8">
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">60+</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Years of recipe
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">9</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Hand-ground spices
                    </div>
                  </div>
                </div>
              </article>

              <article
                className={reducedMotion ? "story-ch2" : "story-ch2 col-start-1 row-start-1"}
              >
                <p className="text-xs uppercase tracking-[0.4em] text-primary">
                  Chapter II · The Peel
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight md:mt-4 md:text-6xl">
                  Emerald skin gives way to tart gold.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:mt-6 md:text-base">
                  Peeled in slow ribbons to uncover crisp, resin-rich flesh just beneath the waxy
                  rind — ready to be scored into bite-sized wedges that drink in mustard oil and
                  roasted spice.
                </p>
                <div className="mt-6 flex gap-10 md:mt-8">
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">100%</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Sun-cured kairi
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">Cold</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Pressed mustard oil
                    </div>
                  </div>
                </div>
              </article>

              <article
                className={reducedMotion ? "story-ch3" : "story-ch3 col-start-1 row-start-1"}
              >
                <p className="text-xs uppercase tracking-[0.4em] text-primary">
                  Chapter III · The Cut
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight md:mt-4 md:text-6xl">
                  Scored into crisp, bite-sized wedges.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:mt-6 md:text-base">
                  Every green mango is parted cleanly off the fibrous pit into firm pickle chunks,
                  exposing porous inner flesh engineered to soak up turmeric, chilli, and mustard
                  seed aromatics.
                </p>
                <div className="mt-6 flex gap-10 md:mt-8">
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">9 Days</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Terrace salt cure
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">Zero</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Synthetic vinegar
                    </div>
                  </div>
                </div>
              </article>

              <article
                className={reducedMotion ? "story-ch4" : "story-ch4 col-start-1 row-start-1"}
              >
                <p className="text-xs uppercase tracking-[0.4em] text-primary">
                  Chapter IV · The Cure
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight md:mt-4 md:text-6xl">
                  Tumbled into mustard oil &amp; whole spice.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:mt-6 md:text-base">
                  Sun-cured mango cubes drop straight into cold-pressed mustard oil infused with
                  cracked rai, roasted fenugreek, turmeric, and coastal chillies — coating every
                  facet evenly.
                </p>
                <div className="mt-6 flex gap-10 md:mt-8">
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">Kachi</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Ghani mustard oil
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-3xl text-primary md:text-4xl">9</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      Heirloom spices
                    </div>
                  </div>
                </div>
              </article>

              <article
                className={reducedMotion ? "story-ch5" : "story-ch5 col-start-1 row-start-1"}
              >
                <p className="text-xs uppercase tracking-[0.4em] text-primary">
                  Chapter V · The Jar
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight md:mt-4 md:text-6xl">
                  Sealed in golden mustard oil.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground md:mt-6 md:text-base">
                  Every small-batch glass jar is sealed to the brim so the oil matures the tart
                  kairi naturally over months — ready for your table.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-5 md:mt-8">
                  <button
                    type="button"
                    onClick={handleDiscoverClick}
                    className="aamrasa-btn inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-6 py-3 text-xs font-medium uppercase tracking-[0.25em] text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Discover Aamrasa
                    <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
                    300g &amp; 500g Glass Jars
                  </span>
                </div>
              </article>
            </div>

            {/* Minimal chapter progress indicator */}
            <div className="hero-fade pointer-events-none absolute inset-x-6 bottom-5 z-20 flex items-center justify-between gap-4 md:inset-x-12">
              <span
                ref={chapterLabelRef}
                className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground"
              >
                I · Raw Harvest
              </span>
              <div className="h-[1px] w-28 overflow-hidden bg-border/60 md:w-44">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left scale-x-0 bg-primary transition-none"
                />
              </div>
              <span className="scroll-hint text-[10px] uppercase tracking-[0.4em] text-muted-foreground">
                Scroll
              </span>
            </div>
          </div>
        </section>

        <AamrasaSections />
      </main>
    </div>
  );
}
