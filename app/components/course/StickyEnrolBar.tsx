"use client";

import { useEffect, useState } from "react";

import { ArrowRight } from "@/app/components/ui/Icons";
import { PriceFigure } from "@/app/components/ui/PriceFigure";

const SHOW_AFTER_PX = 320;
const BOTTOM_GAP_PX = 140;

/** Mobile/tablet bar that jumps to the enrol card; hidden while that card is on screen. */
export function StickyEnrolBar({
  targetId,
  label,
  amount,
  currency,
  strikeAmount,
  playerHref,
}: {
  targetId: string;
  label: string;
  amount: string;
  currency: string;
  strikeAmount?: string;
  playerHref?: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [targetVisible, setTargetVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_GAP_PX;
      setScrolled(window.scrollY > SHOW_AFTER_PX && !atBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => setTargetVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  const visible = scrolled && !targetVisible;

  const buttonClass =
    "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-gold px-5 font-body text-sm font-semibold text-ink transition-colors duration-300 ease-cinema hover:bg-cream";

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink-line bg-ink/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-300 ease-cinema lg:hidden ${
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      }`}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
          <PriceFigure
            value={amount}
            className="font-latin-display text-2xl font-semibold tracking-tightest text-cream"
          />
          <span className="font-body text-sm font-medium text-gold">{currency}</span>
          {strikeAmount ? (
            <span className="font-body text-xs text-cream-faint line-through">
              <span className="bidi-ltr">{strikeAmount}</span>
            </span>
          ) : null}
        </p>
        {playerHref ? (
          <a href={playerHref} className={buttonClass} tabIndex={visible ? 0 : -1}>
            {label}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </a>
        ) : (
          <button
            type="button"
            tabIndex={visible ? 0 : -1}
            className={buttonClass}
            onClick={() =>
              document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            {label}
            <ArrowRight className="h-4 w-4 rotate-90" />
          </button>
        )}
      </div>
    </div>
  );
}
