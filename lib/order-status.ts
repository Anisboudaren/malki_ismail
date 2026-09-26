import type { OrderSource, OrderStatus } from "@prisma/client";

export const PAID_STATUSES: OrderStatus[] = ["PAID"];
export const OPEN_STATUSES: OrderStatus[] = ["PENDING", "CONTACTED", "NO_ANSWER"];
/** Statuses a confirmatrice can move between, including canceled. */
export const AGENT_PIPELINE_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONTACTED",
  "NO_ANSWER",
  "CANCELED",
];
export const AGENT_SETTABLE_STATUSES: OrderStatus[] = [
  ...AGENT_PIPELINE_STATUSES,
  "PAID",
];
export const ALL_ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONTACTED",
  "NO_ANSWER",
  "PAID",
  "COMP",
  "CANCELED",
  "REFUNDED",
];

export function orderStatusLabel(status: OrderStatus, locale: "fr" | "ar" = "fr") {
  const map: Record<OrderStatus, { fr: string; ar: string }> = {
    PENDING: { fr: "Nouveau", ar: "جديد" },
    CONTACTED: { fr: "Contacté", ar: "تم التواصل" },
    NO_ANSWER: { fr: "Sans réponse", ar: "لا رد" },
    PAID: { fr: "Payé", ar: "مدفوع" },
    COMP: { fr: "Offert", ar: "مجاني" },
    CANCELED: { fr: "Annulé", ar: "ملغى" },
    REFUNDED: { fr: "Remboursé", ar: "مسترد" },
  };
  return map[status][locale];
}

export function orderStatusClass(status: OrderStatus) {
  const map: Record<OrderStatus, string> = {
    PENDING: "border-amber-400/40 bg-amber-400/15 text-amber-200",
    CONTACTED: "border-sky-400/40 bg-sky-400/15 text-sky-200",
    NO_ANSWER: "border-orange-400/45 bg-orange-400/15 text-orange-200",
    PAID: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200",
    COMP: "border-violet-400/40 bg-violet-400/15 text-violet-200",
    CANCELED: "border-rose-400/40 bg-rose-400/15 text-rose-200",
    REFUNDED: "border-zinc-400/35 bg-zinc-400/10 text-zinc-300",
  };
  return map[status];
}

export function orderSourceLabel(source: OrderSource, locale: "fr" | "ar" = "fr") {
  const map: Record<OrderSource, { fr: string; ar: string }> = {
    ACCOUNT_REQUEST: { fr: "Demande compte", ar: "طلب حساب" },
    GUEST_ORDER: { fr: "Commande invité", ar: "طلب زائر" },
    MANUAL_GRANT: { fr: "Accès manuel", ar: "منح يدوي" },
  };
  return map[source][locale];
}
