import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-user";
import { Role } from "@prisma/client";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { billingOrderInclude, orderQueueWhere } from "@/lib/billing";
import { PageTitle, Pager } from "@/app/components/dashboard/ui";
import { OrdersQueue } from "@/app/components/dashboard/OrdersQueue";
import { OrdersFilterBar } from "@/app/components/dashboard/OrdersFilterBar";
import { pageArgs, pageCount, parsePage } from "@/lib/pagination";

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: { page?: string; status?: string; course?: string; q?: string };
}) {
  const user = await requireRole(Role.ADMIN);
  const lang = (user.locale === "ar" ? "ar" : "fr") as Locale;
  const status = searchParams.status || "open";
  const courseId = searchParams.course || undefined;
  const q = searchParams.q?.trim() || "";
  const { skip, take, page } = pageArgs(parsePage(searchParams.page));
  const where = orderQueueWhere(status, courseId, q);

  const [total, orders, courses] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: billingOrderInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.course.findMany({
      orderBy: { titleFr: "asc" },
      select: { id: true, titleFr: true },
    }),
  ]);

  const extra = [
    status !== "open" ? `&status=${status}` : "",
    courseId ? `&course=${courseId}` : "",
    q ? `&q=${encodeURIComponent(q)}` : "",
  ].join("");

  return (
    <div>
      <PageTitle title={t(dash.nav.orders, lang)} />
      <OrdersFilterBar
        status={status}
        courseId={courseId}
        query={q}
        courses={courses}
        lang={lang}
      >
        <OrdersQueue orders={orders} lang={lang} showFiche isAdmin />
        <Pager page={page} pageCount={pageCount(total)} extra={extra} />
      </OrdersFilterBar>
    </div>
  );
}
