"use client";

import { EnrolCta } from "./EnrolCta";
import { StickyEnrolBar } from "./StickyEnrolBar";
import { useViewer } from "@/lib/useViewer";

/**
 * The course page is cached for everyone; these wrappers fill in the
 * visitor-specific bits (logged in? enrolled? order pending?) in the browser.
 */
export function ViewerEnrolCta({
  courseId,
  enrolLabel,
  wpHref,
  locale,
  playerHref,
  courseSlug,
}: {
  courseId: string | null;
  enrolLabel: string;
  wpHref?: string;
  locale: string;
  playerHref: string;
  courseSlug: string;
}) {
  const viewer = useViewer(courseId);
  if (!viewer) {
    return <div className="mt-6 h-12 w-full animate-pulse rounded-full bg-ink-line/40" aria-hidden />;
  }
  const enrolled = Boolean(viewer.course?.enrolled);
  return (
    <EnrolCta
      key={viewer.account ? "in" : "out"}
      courseId={courseId}
      loggedIn={Boolean(viewer.account)}
      enrolLabel={enrolLabel}
      wpHref={wpHref}
      locale={locale}
      defaultName={viewer.account?.name ?? ""}
      defaultWhatsapp={viewer.course?.whatsapp ?? ""}
      enrolled={enrolled}
      pending={Boolean(viewer.course?.pending)}
      playerHref={enrolled ? playerHref : undefined}
      courseSlug={courseSlug}
    />
  );
}

export function ViewerStickyEnrolBar({
  courseId,
  targetId,
  enrolLabel,
  openLabel,
  amount,
  currency,
  strikeAmount,
  playerHref,
}: {
  courseId: string;
  targetId: string;
  enrolLabel: string;
  openLabel: string;
  amount: string;
  currency: string;
  strikeAmount?: string;
  playerHref: string;
}) {
  const viewer = useViewer(courseId);
  if (!viewer || viewer.course?.pending) return null;
  const enrolled = Boolean(viewer.course?.enrolled);
  return (
    <StickyEnrolBar
      targetId={targetId}
      label={enrolled ? openLabel : enrolLabel}
      amount={amount}
      currency={currency}
      strikeAmount={strikeAmount}
      playerHref={enrolled ? playerHref : undefined}
    />
  );
}
