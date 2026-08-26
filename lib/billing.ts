import { OrderSource, OrderStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const PAID_STATUSES: OrderStatus[] = [OrderStatus.PAID];
export const OPEN_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONTACTED,
  OrderStatus.NO_ANSWER,
];
export const ALL_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONTACTED,
  OrderStatus.NO_ANSWER,
  OrderStatus.PAID,
  OrderStatus.COMP,
  OrderStatus.CANCELED,
  OrderStatus.REFUNDED,
];

export function monthStart(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function dayStart(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatDzd(amount: number, locale: "fr" | "ar" = "fr") {
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-FR").format(amount);
  return locale === "ar" ? `${formatted} دج` : `${formatted} DA`;
}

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

export function orderSourceLabel(source: OrderSource, locale: "fr" | "ar" = "fr") {
  const map: Record<OrderSource, { fr: string; ar: string }> = {
    ACCOUNT_REQUEST: { fr: "Demande compte", ar: "طلب حساب" },
    GUEST_ORDER: { fr: "Commande invité", ar: "طلب زائر" },
    MANUAL_GRANT: { fr: "Accès manuel", ar: "منح يدوي" },
  };
  return map[source][locale];
}

export function orderQueueWhere(statusParam?: string, courseId?: string) {
  const status =
    !statusParam || statusParam === "open"
      ? { status: { in: OPEN_STATUSES } }
      : statusParam === "all"
        ? {}
        : ALL_ORDER_STATUSES.includes(statusParam as OrderStatus)
          ? { status: statusParam as OrderStatus }
          : { status: { in: OPEN_STATUSES } };
  return {
    ...status,
    ...(courseId ? { courseId } : {}),
  };
}

export type BillingSummary = {
  totalRevenue: number;
  monthRevenue: number;
  pendingAmount: number;
  monthCompCount: number;
};

export async function getBillingSummary(now = new Date()): Promise<BillingSummary> {
  const start = monthStart(now);
  const [paidAll, paidMonth, pending, comps] = await Promise.all([
    prisma.order.aggregate({
      where: { status: OrderStatus.PAID },
      _sum: { amountDzd: true },
    }),
    prisma.order.aggregate({
      where: {
        status: OrderStatus.PAID,
        OR: [{ confirmedAt: { gte: start } }, { confirmedAt: null, createdAt: { gte: start } }],
      },
      _sum: { amountDzd: true },
    }),
    prisma.order.aggregate({
      where: { status: { in: OPEN_STATUSES } },
      _sum: { amountDzd: true },
    }),
    prisma.order.count({
      where: {
        status: OrderStatus.COMP,
        createdAt: { gte: start },
      },
    }),
  ]);

  return {
    totalRevenue: paidAll._sum.amountDzd ?? 0,
    monthRevenue: paidMonth._sum.amountDzd ?? 0,
    pendingAmount: pending._sum.amountDzd ?? 0,
    monthCompCount: comps,
  };
}

export type ConfirmerStats = {
  todayCount: number;
  todayAmount: number;
  allCount: number;
  allAmount: number;
  queueCount: number;
  canceledToday: number;
};

export async function getConfirmerStats(userId: string, now = new Date()): Promise<ConfirmerStats> {
  const start = dayStart(now);
  const paidByMe = { status: OrderStatus.PAID, confirmedById: userId };
  const [today, all, queueCount, canceledToday] = await Promise.all([
    prisma.order.aggregate({
      where: { ...paidByMe, confirmedAt: { gte: start } },
      _sum: { amountDzd: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: paidByMe,
      _sum: { amountDzd: true },
      _count: true,
    }),
    prisma.order.count({ where: { status: { in: OPEN_STATUSES } } }),
    prisma.order.count({
      where: {
        status: OrderStatus.CANCELED,
        updatedAt: { gte: start },
        OR: [{ contactedById: userId }, { confirmedById: userId }],
      },
    }),
  ]);

  return {
    todayCount: today._count,
    todayAmount: today._sum.amountDzd ?? 0,
    allCount: all._count,
    allAmount: all._sum.amountDzd ?? 0,
    queueCount,
    canceledToday,
  };
}

export const billingOrderInclude = {
  course: { select: { id: true, titleFr: true, titleAr: true, slug: true, priceDzd: true } },
  user: { select: { id: true, name: true, email: true } },
  confirmedBy: { select: { id: true, name: true, email: true } },
  contactedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

export type QueueOrder = Prisma.OrderGetPayload<{ include: typeof billingOrderInclude }>;

export function displayOrderName(order: {
  name: string;
  user?: { name: string | null; email: string } | null;
}) {
  return order.user?.name || order.name || order.user?.email || "—";
}

export function handlerName(user: { name: string | null; email: string } | null | undefined) {
  if (!user) return null;
  return user.name || user.email;
}
