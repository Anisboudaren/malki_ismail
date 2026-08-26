import { Role } from "@prisma/client";

import { requireRole } from "@/lib/require-user";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { formatDzd, getConfirmerStats } from "@/lib/billing";
import { PageTitle, StatCard, btnGhost } from "@/app/components/dashboard/ui";
import Link from "next/link";

export default async function ConfirmHome() {
  const user = await requireRole(Role.CONFIRMATRICE);
  const lang = (user.locale === "ar" ? "ar" : "fr") as Locale;
  const stats = await getConfirmerStats(user.id);

  return (
    <div>
      <PageTitle kicker="Espace confirmatrice" title={t(dash.nav.overview, lang)} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Payé aujourd’hui" value={stats.todayCount} />
        <StatCard label="Montant aujourd’hui" value={formatDzd(stats.todayAmount, lang)} />
        <StatCard label="Payé au total" value={stats.allCount} />
        <StatCard label="Montant total" value={formatDzd(stats.allAmount, lang)} />
        <StatCard label="File à traiter" value={stats.queueCount} />
        <StatCard label="Annulé aujourd’hui" value={stats.canceledToday} />
      </div>
      <div className="mt-6">
        <Link href="/confirm/orders" className={btnGhost}>
          {t(dash.nav.orders, lang)}
        </Link>
      </div>
    </div>
  );
}
