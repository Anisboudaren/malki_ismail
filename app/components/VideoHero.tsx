"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

import { hero } from "@/content/content";
import { useT } from "@/lib/LocaleProvider";
import { ArrowRight } from "./ui/Icons";

const BEAT_MS = 3000;
const CINEMA_EASE = [0.16, 1, 0.3, 1] as const;
const BEAT_TRANSITION = { duration: 0.9, ease: CINEMA_EASE };
const BEAT_VARIANTS = {
  enter: { opacity: 0, y: 44, filter: "blur(10px)" },
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -32, filter: "blur(8px)" },
};
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export const heroVideo = {
  mobile: "/videos/hero-mobile.mp4", // 406x720, ~1.1 MB
  mp4: "/videos/hero.mp4", // 608x1080, ~2.2 MB
  poster: "/videos/hero-poster.webp",
} as const;

const BEAT_COUNT = 3;

export default function VideoHero() {
  const { t } = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [beat, setBeat] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION);
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reduced) {
      video.pause();
      return;
    }

    const play = () => {
      video.muted = true;
      void video.play().catch(() => undefined);
    };
    play();

    const onVisibility = () => {
      if (document.hidden) video.pause();
      else play();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setBeat((current) => (current + 1) % BEAT_COUNT);
    }, BEAT_MS);
    return () => window.clearInterval(id);
  }, [reduced, beat]);

  const labels = [
    `${t(hero.headline.lead)} ${t(hero.headline.accent)}`,
    t(hero.subheadline.text),
    t(hero.closing.title).replace(/\n/g, " "),
  ];

  return (
    <section id="hero" className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-ink">
      <Image
        src={heroVideo.poster}
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden
        className="object-cover"
      />
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={heroVideo.poster}
        aria-hidden
      >
        <source src={heroVideo.mobile} type="video/mp4" media="(max-width: 767px)" />
        <source src={heroVideo.mp4} type="video/mp4" />
      </video>
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_35%,transparent_20%,rgba(0,0,0,0.6)_70%,rgba(0,0,0,0.92)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink via-ink/60 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/45 to-transparent rtl:bg-gradient-to-l"
      />
      <div aria-hidden className="film-grain absolute inset-0" />

      {reduced ? (
        <StaticCopy />
      ) : (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="shell relative grid h-full grid-cols-1 grid-rows-1 items-end pb-28 md:items-center md:pb-20"
            aria-live="polite"
          >
            <AnimatePresence mode="sync">
              {beat === 0 ? (
                <motion.div
                  key="headline"
                  variants={BEAT_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={BEAT_TRANSITION}
                  className="col-start-1 row-start-1 self-end md:self-center"
                >
                  <p className="eyebrow mb-5">{t(hero.eyebrow)}</p>
                  <h1 className="heading-xl max-w-4xl text-balance">
                    {t(hero.headline.lead)}
                    <br />
                    <span className="text-gold-muted">{t(hero.headline.accent)}</span>
                  </h1>
                </motion.div>
              ) : null}
              {beat === 1 ? (
                <motion.p
                  key="sub"
                  variants={BEAT_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={BEAT_TRANSITION}
                  className="body-lg col-start-1 row-start-1 max-w-2xl self-end text-pretty text-xl leading-snug text-cream md:self-center md:text-3xl"
                >
                  {t(hero.subheadline.text)}
                </motion.p>
              ) : null}
              {beat === 2 ? (
                <motion.div
                  key="closing"
                  variants={BEAT_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={BEAT_TRANSITION}
                  className="pointer-events-auto col-start-1 row-start-1 self-end md:self-center"
                >
                  <h2 className="heading-lg mb-8 whitespace-pre-line text-balance">
                    {t(hero.closing.title)}
                  </h2>
                  <HeroCtas />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <div
            className="pointer-events-auto absolute inset-y-0 end-3 z-10 flex flex-col justify-end pb-28 md:justify-center md:pb-0 md:end-6"
            role="navigation"
            aria-label={t(hero.scrollHint)}
          >
            {labels.map((label, index) => {
              const current = index === beat;
              return (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  aria-current={current ? "true" : undefined}
                  onClick={() => setBeat(index)}
                  className="grid h-8 w-8 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <span
                    className={`block rounded-full transition-[width,height,background-color] duration-300 ease-cinema ${
                      current ? "h-2.5 w-2.5 bg-gold" : "h-1.5 w-1.5 bg-cream/35"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function HeroCtas() {
  const { t } = useT();
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <a
        href={hero.closing.primary.href}
        className="group inline-flex items-center justify-center gap-2 rounded-full bg-gold px-7 py-3.5 font-body text-sm font-semibold text-ink transition-colors duration-300 ease-cinema hover:bg-cream"
      >
        {t(hero.closing.primary.label)}
        <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-cinema group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
      </a>
      <a
        href={hero.closing.secondary.href}
        className="inline-flex items-center justify-center rounded-full border border-cream/25 px-7 py-3.5 font-body text-sm font-medium text-cream transition-colors duration-300 ease-cinema hover:border-cream/60"
      >
        {t(hero.closing.secondary.label)}
      </a>
    </div>
  );
}

function StaticCopy() {
  const { t } = useT();
  return (
    <div className="shell relative flex h-full flex-col justify-end pb-28 md:justify-center md:pb-20">
      <p className="eyebrow mb-5">{t(hero.eyebrow)}</p>
      <h1 className="heading-xl max-w-4xl text-balance">
        {t(hero.headline.lead)}
        <br />
        <span className="text-gold-muted">{t(hero.headline.accent)}</span>
      </h1>
      <p className="body-lg mt-7 max-w-xl text-pretty">{t(hero.subheadline.text)}</p>
      <div className="mt-10">
        <HeroCtas />
      </div>
    </div>
  );
}
