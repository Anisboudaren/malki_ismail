import Link from "next/link";

import { saveOrderNote } from "@/app/actions/orders";
import { OrderContactButtons } from "@/app/components/dashboard/OrderContactButtons";
import { OrderStatusSelect } from "@/app/components/dashboard/OrderStatusSelect";
import { EmptyState, btnGhost, inputClass } from "@/app/components/dashboard/ui";
import { dash } from "@/content/dashboard";
import {
  displayOrderName,
  formatDzd,
  handlerName,
  orderSourceLabel,
  type QueueOrder,
} from "@/lib/billing";
import { t, type Locale } from "@/lib/i18n";
import { asFormAction } from "@/lib/form-action";

export function OrdersQueue({
  orders,
  lang,
  showFiche = false,
  isAdmin = false,
}: {
  orders: QueueOrder[];
  lang: Locale;
  showFiche?: boolean;
  isAdmin?: boolean;
}) {
  if (orders.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState>{t(dash.empty.orders, lang)}</EmptyState>
      </div>
    );
  }

  return (
    <>
      <ul className="mt-6 space-y-3 md:hidden">
        {orders.map((order) => (
          <li key={order.id} className="rounded-2xl border border-ink-line bg-ink-card p-4">
            <p className="font-body text-sm font-medium text-cream">{displayOrderName(order)}</p>
            <p className="mt-1 font-body text-xs text-cream-dim">{order.course.titleFr}</p>
            <p className="mt-1 font-body text-sm text-cream">{formatDzd(order.amountDzd, lang)}</p>
            <p className="mt-1 font-body text-xs text-cream-faint" dir="ltr">
              {order.whatsapp || "—"}
            </p>
            <div className="mt-3">
              <OrderStatusSelect
                orderId={order.id}
                status={order.status}
                needsEmail={!order.userId}
                lang={lang}
                isAdmin={isAdmin}
              />
            </div>
            <p className="mt-2 font-body text-xs text-cream-faint">{orderSourceLabel(order.source, lang)}</p>
            <p className="mt-1 font-body text-xs text-cream-faint">
              {order.createdAt.toLocaleString(lang === "ar" ? "ar-DZ" : "fr-FR")}
            </p>
            <OrderHandlers order={order} />
            <div className="mt-3">
              <OrderContactButtons
                name={displayOrderName(order)}
                whatsapp={order.whatsapp}
                courseTitle={order.course.titleFr}
              />
            </div>
            <OrderExtras order={order} showFiche={showFiche} />
          </li>
        ))}
      </ul>

      <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-ink-line md:block">
        <table className="w-full min-w-[880px] text-start font-body text-sm">
          <thead className="border-b border-ink-line text-cream-faint">
            <tr>
              <th className="px-4 py-3 font-medium">Élève</th>
              <th className="px-4 py-3 font-medium">Cours</th>
              <th className="px-4 py-3 font-medium">Montant</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Suivi</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-ink-line align-top last:border-0">
                <td className="px-4 py-3">
                  <p className="text-cream">{displayOrderName(order)}</p>
                  <p className="mt-1 text-xs text-cream-faint" dir="ltr">
                    {order.whatsapp || "—"}
                  </p>
                </td>
                <td className="px-4 py-3 text-cream-dim">{order.course.titleFr}</td>
                <td className="px-4 py-3 tabular-nums">{formatDzd(order.amountDzd, lang)}</td>
                <td className="px-4 py-3">
                  <OrderStatusSelect
                    orderId={order.id}
                    status={order.status}
                    needsEmail={!order.userId}
                    lang={lang}
                    isAdmin={isAdmin}
                  />
                  <p className="mt-1 text-xs text-cream-faint">{orderSourceLabel(order.source, lang)}</p>
                </td>
                <td className="px-4 py-3 text-cream-faint">
                  <OrderHandlers order={order} />
                </td>
                <td className="px-4 py-3 text-cream-faint">
                  {order.createdAt.toLocaleDateString(lang === "ar" ? "ar-DZ" : "fr-FR")}
                </td>
                <td className="px-4 py-3">
                  <OrderContactButtons
                    name={displayOrderName(order)}
                    whatsapp={order.whatsapp}
                    courseTitle={order.course.titleFr}
                  />
                  <OrderExtras order={order} showFiche={showFiche} compact />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function OrderHandlers({ order }: { order: QueueOrder }) {
  const contacted = handlerName(order.contactedBy);
  const confirmed = handlerName(order.confirmedBy);
  return (
    <div className="space-y-0.5 font-body text-xs text-cream-dim">
      {contacted ? <p>Contacté par {contacted}</p> : null}
      {confirmed ? <p>Confirmé par {confirmed}</p> : !contacted ? <p>—</p> : null}
    </div>
  );
}

function OrderExtras({
  order,
  showFiche,
  compact,
}: {
  order: QueueOrder;
  showFiche?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "mt-3" : "mt-3"}`}>
      {showFiche && order.user ? (
        <Link href={`/admin/users/${order.user.id}`} className={btnGhost}>
          Fiche
        </Link>
      ) : null}
      <form action={asFormAction(saveOrderNote.bind(null, order.id))} className="flex min-w-[12rem] flex-1 gap-2">
        <input
          name="note"
          defaultValue={order.note}
          placeholder="Note…"
          className={`${inputClass} min-h-11`}
        />
        <button type="submit" className={btnGhost}>
          Note
        </button>
      </form>
    </div>
  );
}
