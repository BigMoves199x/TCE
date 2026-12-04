
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const stages = [
  {
    number: "01",
    label: "Explore",
    title: "What if?",
    description: "Before an idea becomes something, there is curiosity, a question, a possibility of something worth following.",
    accent: "#EAC435",
    background: "#F3EFE5",
  },
  {
    number: "02",
    label: "Create",
    title: "Give it form.",
    description: "Creativity gives possibility a language,something we can begin to see, feel and understand.",
    accent: "#FB4D3D",
    background: "#F6E9E3",
  },
  {
    number: "03",
    label: "Build",
    title: "Make it real.",
    description: "Design, technology and structure move an idea beyond imagination and into something people can experience.",
    accent: "#03CEA4",
    background: "#E7F4EF",
  },
  {
    number: "04",
    label: "Explore again",
    title: "There is always more to discover.",
    description: "Building rarely ends the journey. Sometimes what you create reveals the next question, the next possibility and somewhere new to explore.",
    accent: "#EAC435",
    background: "#F2E9C9",
  },
];

export default function ObserverShowcase() {
  const rootRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [isEnhanced, setIsEnhanced] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const media = gsap.matchMedia();

    media.add("(min-width: 768px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)", () => {
      const panels = gsap.utils.toArray<HTMLElement>("[data-stage]", root);
      const background = root.querySelector<HTMLElement>("[data-background]");
      const progress = gsap.utils.toArray<HTMLElement>("[data-progress]", root);

      if (!background || panels.length !== stages.length) return;

      let current = 0;
      let transition: gsap.core.Timeline | null = null;

      setIsEnhanced(true);
      setActiveStage(0);

      gsap.set(panels, {
        position: "absolute",
        inset: 0,
        autoAlpha: 0,
        pointerEvents: "none",
      });

      gsap.set(panels[0], {
        autoAlpha: 1,
        pointerEvents: "auto",
      });

      gsap.set(background, {
        backgroundColor: stages[0].background,
      });

      gsap.set(progress, {
        scaleX: 0,
        transformOrigin: "left center",
      });

      gsap.set(progress[0], { scaleX: 1 });

      function animateStage(index: number, direction: number) {
        if (index === current || !panels[index]) return;

        transition?.kill();

        const outgoing = panels[current];
        const incoming = panels[index];

        const words = incoming.querySelectorAll("[data-word]");
        const kicker = incoming.querySelector("[data-kicker]");
        const description = incoming.querySelector("[data-description]");
        const artwork = incoming.querySelector("[data-artwork]");
        const shapes = incoming.querySelectorAll("[data-shape]");

        panels.forEach((panel) => {
          gsap.set(panel, {
            autoAlpha: 0,
            pointerEvents: "none",
          });
        });

        gsap.set(outgoing, {
          autoAlpha: 1,
          zIndex: 1,
        });

        gsap.set(incoming, {
          autoAlpha: 1,
          zIndex: 2,
          pointerEvents: "auto",
        });

        current = index;
        setActiveStage(index);

        transition = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            panels.forEach((panel, i) => {
              gsap.set(panel, {
                autoAlpha: i === current ? 1 : 0,
                pointerEvents: i === current ? "auto" : "none",
                zIndex: i === current ? 2 : 0,
              });
            });
          },
        });

        transition.to(outgoing, {
          autoAlpha: 0,
          duration: 0.25,
          ease: "power2.out",
        }, 0);

        transition.to(background, {
          backgroundColor: stages[index].background,
          duration: 0.85,
          ease: "power2.inOut",
        }, 0);

        transition.fromTo(kicker, {
          x: -18 * direction,
          autoAlpha: 0,
        }, {
          x: 0,
          autoAlpha: 1,
          duration: 0.45,
        }, 0.1);

        /* DISTINCT TEXT ANIMATION FOR EACH STAGE */

        if (index === 0) {
          transition.fromTo(words, {
            x: (i: number) => (i % 2 === 0 ? -35 : 35) * direction,
            y: 15 * direction,
            rotation: (i: number) => i % 2 === 0 ? -3 : 3,
            scale: 1,
            autoAlpha: 0,
          }, {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.85,
            stagger: 0.08,
          }, 0.15);
        }

        if (index === 1) {
          transition.fromTo(words, {
            x: (i: number) => (i % 2 === 0 ? -65 : 65) * direction,
            y: 0,
            rotation: (i: number) => i % 2 === 0 ? -6 : 6,
            scale: 0.9,
            autoAlpha: 0,
          }, {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.85,
            stagger: 0.08,
            ease: "back.out(1.35)",
          }, 0.15);
        }

        if (index === 2) {
          transition.fromTo(words, {
            x: 0,
            yPercent: 110 * direction,
            rotation: 0,
            scale: 1,
            autoAlpha: 0,
          }, {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.9,
            stagger: 0.09,
            ease: "power4.out",
          }, 0.15);
        }

        if (index === 3) {
          transition.fromTo(words, {
            x: (i: number) => (i - (words.length - 1) / 2) * 30 * direction,
            y: 18 * direction,
            rotation: 0,
            scale: 0.88,
            autoAlpha: 0,
          }, {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.95,
            stagger: 0.065,
            ease: "expo.out",
          }, 0.15);
        }

        transition.fromTo(description, {
          y: 18 * direction,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.65,
        }, 0.4);

        transition.fromTo(artwork, {
          scale: 0.9,
          rotation: -5 * direction,
          autoAlpha: 0,
        }, {
          scale: 1,
          rotation: 0,
          autoAlpha: 1,
          duration: 1.05,
          ease: "power3.out",
        }, 0.05);

        transition.fromTo(shapes, {
          scale: 0.55,
          autoAlpha: 0,
          transformOrigin: "50% 50%",
        }, {
          scale: 1,
          autoAlpha: 1,
          duration: 0.8,
          stagger: 0.065,
          ease: "back.out(1.3)",
        }, 0.15);

        transition.to(progress, {
          scaleX: (i: number) => i <= index ? 1 : 0,
          duration: 0.45,
          stagger: 0.035,
        }, 0);
      }

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${window.innerHeight * 3}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,

        snap: {
          snapTo: 1 / (stages.length - 1),
          duration: { min: 0.2, max: 0.5 },
          delay: 0.15,
          ease: "power2.inOut",
          inertia: false,
        },

        onUpdate: (self) => {
          const index = Math.min(
            stages.length - 1,
            Math.max(0, Math.round(self.progress * (stages.length - 1))),
          );

          animateStage(index, self.direction);
        },
      });

      triggerRef.current = trigger;

      return () => {
        transition?.kill();
        trigger.kill();
        triggerRef.current = null;

        gsap.set(panels, {
          clearProps: "position,inset,opacity,visibility,pointerEvents,zIndex",
        });

        gsap.set(root.querySelectorAll("[data-word], [data-kicker], [data-description], [data-artwork], [data-shape], [data-progress]"), {
          clearProps: "transform,opacity,visibility,transformOrigin",
        });

        gsap.set(background, {
          clearProps: "backgroundColor",
        });

        setIsEnhanced(false);
        setActiveStage(0);
      };
    });

    return () => media.revert();
  }, []);

  function navigateToStage(index: number) {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const progress = index / (stages.length - 1);
    const position = trigger.start + (trigger.end - trigger.start) * progress;

    window.scrollTo({
      top: position,
      behavior: "smooth",
    });
  }

  function continueExploring() {
    const trigger = triggerRef.current;

    if (trigger) {
      if (activeStage < stages.length - 1) {
        navigateToStage(activeStage + 1);
      } else {
        window.scrollTo({
          top: trigger.end + window.innerHeight * 0.85,
          behavior: "smooth",
        });
      }

      return;
    }

    const nextSection = rootRef.current?.nextElementSibling;

    nextSection?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }

  return (
    <section
      ref={rootRef}
      id="creative-journey"
      aria-label="An idea takes shape"
      className="relative isolate w-full overflow-hidden bg-[#F3EFE5] text-[#07111F]"
    >

      {/* CHANGING BACKGROUND */}
      <div data-background aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#F3EFE5]" />

      {/* EDITORIAL GRID */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: "linear-gradient(#07111F 1px, transparent 1px), linear-gradient(90deg, #07111F 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      {/* PAPER TEXTURE */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className={`relative mx-auto flex w-full max-w-[1500px] flex-col px-5 sm:px-10 lg:px-16 xl:px-20 ${isEnhanced ? "h-[100svh] pt-28 pb-7" : "py-16 sm:py-24"}`}>

        {/* HEADER */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-4 border-b border-[#07111F]/10 pb-5">

          <div className="flex items-center gap-2.5">
            <span className="size-2 rounded-full bg-[#03CEA4]" />
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#07111F]/65 sm:text-[10px] sm:tracking-[0.24em]">
              The Creative Explorer
            </span>
          </div>

          <span className="text-right text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/55 sm:text-[10px] sm:tracking-[0.2em]">
            An idea takes shape
          </span>

        </header>

        {/* CREATIVE JOURNEY */}
        <div className={`relative w-full ${isEnhanced ? "min-h-0 flex-1" : "flex flex-col gap-5 py-6"}`}>

          {stages.map((stage, index) => (
            <article
              key={stage.label}
              data-stage
              aria-hidden={isEnhanced && activeStage !== index ? true : undefined}
              style={!isEnhanced ? { backgroundColor: stage.background } : undefined}
              className={`idea-stage w-full ${
                isEnhanced
                  ? "flex items-center"
                  : "relative overflow-hidden rounded-[1.5rem] border border-[#07111F]/10 px-6 py-10 sm:px-10 sm:py-14"
              }`}
            >

              <div className={`grid w-full items-center ${isEnhanced ? "grid-cols-[1.1fr_0.9fr] gap-6 lg:gap-14" : "grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12"}`}>

                {/* TEXT COMPOSITION */}
                <div className="relative z-10 min-w-0">

                  <div data-kicker className="mb-6 flex items-center gap-3 sm:mb-8">
                    <span
                      style={{ backgroundColor: stage.accent }}
                      className="size-3 shrink-0 rounded-full"
                    />

                    <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#07111F]/70 sm:text-[11px]">
                      {stage.label}
                    </span>

                    <span className="h-px w-10 bg-[#07111F]/15 sm:w-16" />
                  </div>

                  <h2 className={`font-abril leading-[1.02] tracking-[-0.055em] ${
                    index === 3
                      ? "text-[clamp(2.7rem,4.6vw,5.5rem)]"
                      : "text-[clamp(3.5rem,6.2vw,7.5rem)]"
                  }`}>
                    {stage.title.split(" ").map((word, wordIndex) => (
                      <span key={`${word}-${wordIndex}`} className="mr-[0.19em] inline-block overflow-hidden pb-[0.12em]">
                        <span data-word className="inline-block">
                          {word}
                        </span>
                      </span>
                    ))}
                  </h2>

                  <p data-description className="mt-6 max-w-[540px] text-[15px] leading-[1.85] text-[#07111F]/65 sm:text-[17px] lg:mt-8 lg:text-[18px]">
                    {stage.description}
                  </p>

                </div>

                {/* ARTWORK */}
                <div className="relative flex min-w-0 items-center justify-center">

                  <div
                    data-artwork
                    aria-hidden="true"
                    className={`relative aspect-square w-full ${isEnhanced ? "max-w-[470px]" : "max-w-[320px] sm:max-w-[380px]"}`}
                  >

                    <StageArtwork index={index} />

                  </div>

                </div>

              </div>
            </article>
          ))}

        </div>

        {/* FOOTER AND PROGRESS */}
        <footer className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-5 border-t border-[#07111F]/10 pt-5">

          {isEnhanced ? (
            <div className="flex items-center gap-2 lg:gap-4">

              {stages.map((stage, index) => (
                <button
                  key={stage.label}
                  type="button"
                  onClick={() => navigateToStage(index)}
                  aria-label={`Explore stage ${index + 1}: ${stage.label}`}
                  aria-current={activeStage === index ? "step" : undefined}
                  className="group flex min-w-[42px] flex-col gap-2 rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] lg:min-w-[85px]"
                >
                  <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-[#07111F]/10">
                    <span
                      data-progress
                      style={{ backgroundColor: stage.accent }}
                      className="absolute inset-0 block rounded-full"
                    />
                  </span>

                  <span className={`text-[9px] font-semibold uppercase tracking-[0.1em] transition-colors duration-300 ${
                    activeStage === index
                      ? "text-[#07111F]"
                      : "text-[#07111F]/40 group-hover:text-[#07111F]"
                  }`}>
                    {stage.label}
                  </span>
                </button>
              ))}

            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#EAC435]" />
              <span className="size-2 rounded-full bg-[#FB4D3D]" />
              <span className="size-2 rounded-full bg-[#03CEA4]" />
              <span className="size-2 rounded-full bg-[#345995]" />
            </div>
          )}

          <button
            type="button"
            onClick={continueExploring}
            className="group inline-flex items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
          >
            <span className="text-[9px] font-semibold uppercase tracking-[0.17em] text-[#07111F]/65 sm:text-[10px]">
              {isEnhanced && activeStage < stages.length - 1 ? "Scroll to explore" : "Keep exploring"}
            </span>

            <span className="grid size-10 place-items-center rounded-full border border-[#07111F]/15 transition-colors duration-300 group-hover:border-[#07111F] group-hover:bg-[#07111F] group-hover:text-white">

              {isEnhanced && activeStage < stages.length - 1 ? (
                <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" />
              ) : (
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              )}

            </span>
          </button>

        </footer>
      </div>
    </section>
  );
}

/* CREATIVE ARTWORKS */

function StageArtwork({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full overflow-visible"
    >

      {/* SHARED CONSTRUCTION GRID */}
      <circle cx="240" cy="240" r="204" stroke="#07111F" strokeOpacity="0.08" strokeDasharray="3 7" />
      <circle cx="240" cy="240" r="174" stroke="#07111F" strokeOpacity="0.06" />

      <path d="M20 240H460M240 20V460" stroke="#07111F" strokeOpacity="0.09" />

      <path d="M40 32V48M32 40H48M440 32V48M432 40H448M40 432V448M32 440H48M440 432V448M432 440H448" stroke="#07111F" strokeOpacity="0.22" />

      {/* STAGE 01 — EXPLORE */}
      {index === 0 && (
        <g>
          <circle data-shape cx="240" cy="240" r="146" stroke="#07111F" strokeOpacity="0.22" />

          <circle data-shape cx="240" cy="240" r="106" stroke="#345995" strokeOpacity="0.35" />

          <circle data-shape cx="240" cy="240" r="68" stroke="#07111F" strokeOpacity="0.12" />

          <circle data-shape cx="240" cy="240" r="35" fill="#EAC435" />

          <circle data-shape cx="240" cy="94" r="7" fill="#03CEA4" />

          <circle data-shape cx="137" cy="343" r="6" fill="#FB4D3D" />

          <circle data-shape cx="386" cy="240" r="5" fill="#345995" />

          <path data-shape d="M240 240L343 137" stroke="#07111F" strokeOpacity="0.25" strokeDasharray="4 5" />

          <path d="M343 128V146M334 137H352" stroke="#CA1551" strokeWidth="1.5" />
        </g>
      )}

      {/* STAGE 02 — CREATE */}
      {index === 1 && (
        <g>

          <circle data-shape cx="204" cy="194" r="106" fill="#FB4D3D" />

          <g transform="rotate(14 302 265)">
            <rect data-shape x="222" y="185" width="160" height="160" rx="3" fill="#345995" />
          </g>

          <circle data-shape cx="179" cy="325" r="59" fill="#EAC435" />

          <circle data-shape cx="350" cy="112" r="24" fill="#03CEA4" />

          <g transform="rotate(-12 130 275)">
            <rect data-shape x="90" y="235" width="80" height="80" stroke="#07111F" strokeOpacity="0.3" />
          </g>

          <path data-shape d="M89 111L392 365" stroke="#07111F" strokeOpacity="0.18" strokeDasharray="5 7" />

          <circle data-shape cx="373" cy="365" r="7" fill="#CA1551" />

          <path d="M100 77V99M89 88H111" stroke="#07111F" strokeOpacity="0.5" />

        </g>
      )}

      {/* STAGE 03 — BUILD */}
      {index === 2 && (
        <g>

          <ellipse data-shape cx="240" cy="391" rx="145" ry="20" fill="#07111F" fillOpacity="0.055" />

          <path
            data-shape
            d="M240 79L388 164L240 250L92 164Z"
            fill="#03CEA4"
          />

          <path
            data-shape
            d="M92 164L240 250V405L92 319Z"
            fill="#345995"
          />

          <path
            data-shape
            d="M240 250L388 164V319L240 405Z"
            fill="#07111F"
          />

          <path d="M166 122L314 207M314 122L166 207" stroke="white" strokeOpacity="0.35" />

          <path d="M166 207V362M92 242L240 327" stroke="white" strokeOpacity="0.2" />

          <path d="M314 207V362M240 327L388 242" stroke="white" strokeOpacity="0.2" />

          <path data-shape d="M240 79V32M388 164L433 138M92 164L47 138" stroke="#07111F" strokeOpacity="0.3" strokeDasharray="4 5" />

          <circle data-shape cx="240" cy="32" r="7" fill="#EAC435" />

          <circle data-shape cx="433" cy="138" r="5" fill="#FB4D3D" />

          <circle data-shape cx="47" cy="138" r="5" fill="#CA1551" />

        </g>
      )}

      {/* STAGE 04 — EXPLORE AGAIN */}
      {index === 3 && (
        <g>

          {[45, 85, 125, 165, 200].map((radius, ringIndex) => (
            <circle
              key={radius}
              data-shape
              cx="240"
              cy="240"
              r={radius}
              stroke="#345995"
              strokeOpacity={0.65 - ringIndex * 0.09}
              strokeWidth={ringIndex === 0 ? 1.8 : 1}
            />
          ))}

          <circle data-shape cx="240" cy="240" r="18" fill="#EAC435" />

          <circle data-shape cx="240" cy="75" r="13" fill="#03CEA4" />

          <circle data-shape cx="365" cy="240" r="12" fill="#FB4D3D" />

          <circle data-shape cx="123" cy="357" r="10" fill="#CA1551" />

          <circle data-shape cx="180" cy="180" r="7" fill="#345995" />

          <circle data-shape cx="381" cy="99" r="8" fill="#EAC435" />

          <path data-shape d="M240 240L381 99M240 240L123 357" stroke="#07111F" strokeOpacity="0.2" strokeDasharray="4 6" />

          <path d="M420 356V378M409 367H431" stroke="#345995" strokeWidth="1.5" />

        </g>
      )}

    </svg>
  );
}
