import { OrderStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { ALL_ORDER_STATUSES, OPEN_STATUSES } from "@/lib/order-status";

export {
  PAID_STATUSES,
  OPEN_STATUSES,
  AGENT_PIPELINE_STATUSES,
  AGENT_SETTABLE_STATUSES,
  ALL_ORDER_STATUSES,
  orderStatusLabel,
  orderStatusClass,
  orderSourceLabel,
} from "@/lib/order-status";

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

/** Local part of a phone number, so 0555…, +213555… and 555… all match. */
function phoneCore(query: string) {
  const onlyDigits = query.replace(/\D/g, "");
  return onlyDigits.replace(/^00/, "").replace(/^213/, "").replace(/^0/, "");
}

function orderSearchWhere(query: string): Prisma.OrderWhereInput {
  const text = { contains: query, mode: Prisma.QueryMode.insensitive };
  const phone = phoneCore(query);
  return {
    OR: [
      { name: text },
      { email: text },
      { user: { is: { name: text } } },
      { user: { is: { email: text } } },
      { course: { is: { titleFr: text } } },
      { course: { is: { titleAr: text } } },
      ...(phone.length >= 3 ? [{ whatsapp: { contains: phone } }] : []),
    ],
  };
}

export function orderQueueWhere(
  statusParam?: string,
  courseId?: string,
  search?: string,
): Prisma.OrderWhereInput {
  const status =
    !statusParam || statusParam === "open"
      ? { status: { in: OPEN_STATUSES } }
      : statusParam === "all"
        ? {}
        : ALL_ORDER_STATUSES.includes(statusParam as OrderStatus)
          ? { status: statusParam as OrderStatus }
          : { status: { in: OPEN_STATUSES } };
  const query = search?.trim().slice(0, 100);
  return {
    ...status,
    ...(courseId ? { courseId } : {}),
    ...(query ? orderSearchWhere(query) : {}),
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
