import { ALL_ORDER_STATUSES, orderStatusLabel } from "@/lib/billing";
import { btnGhost } from "@/app/components/dashboard/ui";
import type { Locale } from "@/lib/i18n";

export function OrdersFilterBar({
  action,
  status,
  courseId,
  courses,
  lang,
}: {
  action: string;
  status: string;
  courseId?: string;
  courses: { id: string; titleFr: string }[];
  lang: Locale;
}) {
  return (
    <form className="mt-2 flex flex-wrap gap-2" method="get" action={action}>
      <select name="status" defaultValue={status} className="min-h-11 rounded-full border border-ink-line bg-ink px-4 font-body text-sm text-cream">
        <option value="open">À traiter</option>
        <option value="all">Tous les statuts</option>
        {ALL_ORDER_STATUSES.map((value) => (
          <option key={value} value={value}>
            {orderStatusLabel(value, lang)}
          </option>
        ))}
      </select>
      <select name="course" defaultValue={courseId ?? ""} className="min-h-11 rounded-full border border-ink-line bg-ink px-4 font-body text-sm text-cream">
        <option value="">Tous les cours</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.titleFr}
          </option>
        ))}
      </select>
      <button type="submit" className={btnGhost}>
        Filtrer
      </button>
    </form>
  );
}
