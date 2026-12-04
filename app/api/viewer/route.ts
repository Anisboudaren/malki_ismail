import { NextResponse } from "next/server";

import { getNavUser, getAuthUser } from "@/lib/require-user";
import { prisma } from "@/lib/prisma";
import { AUTH_HINT_COOKIE } from "@/lib/auth-hint";

export const dynamic = "force-dynamic";

/** Who is looking at a cached public page (+ their status for one course). */
export async function GET(request: Request) {
  const courseId = new URL(request.url).searchParams.get("courseId");
  const account = await getNavUser();
  const headers = { "Cache-Control": "private, no-store" };

  if (!account) {
    const res = NextResponse.json({ account: null, course: null }, { headers });
    res.cookies.set(AUTH_HINT_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }

  let course: { enrolled: boolean; pending: boolean; whatsapp: string } | null = null;
  if (courseId) {
    const user = await getAuthUser();
    if (user) {
      const [enrollment, order, profile] = await Promise.all([
        prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId } },
          select: { id: true },
        }),
        prisma.order.findFirst({
          where: {
            userId: user.id,
            courseId,
            status: { in: ["PENDING", "CONTACTED", "NO_ANSWER"] },
          },
          select: { id: true },
        }),
        prisma.user.findUnique({ where: { id: user.id }, select: { whatsapp: true } }),
      ]);
      course = {
        enrolled: Boolean(enrollment),
        pending: Boolean(order),
        whatsapp: profile?.whatsapp ?? "",
      };
    }
  }
  return NextResponse.json({ account, course }, { headers });
}
