import Link from "next/link";
import { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-user";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { EmptyState, Field, PageTitle, btnGhost, inputClass } from "@/app/components/dashboard/ui";
import { SaveButton } from "@/app/components/dashboard/SaveButton";
import { createInstructor } from "@/app/actions/admin";
import { asFormAction } from "@/lib/form-action";

export default async function AdminInstructors() {
  const user = await requireRole(Role.ADMIN);
  const lang = (user.locale === "ar" ? "ar" : "fr") as Locale;
  const instructors = await prisma.user.findMany({
    where: { role: Role.TEACHER },
    include: { teacherProfile: true, _count: { select: { coursesTaught: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageTitle title={t(dash.nav.instructors, lang)} />
      {instructors.length === 0 ? (
        <EmptyState>{t(dash.empty.instructors, lang)}</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {instructors.map((instructor) => (
            <li key={instructor.id} className="rounded-2xl border border-ink-line bg-ink-card p-5">
              <div className="flex items-start gap-4">
                {instructor.avatarUrl ? (
                  <img src={instructor.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
                ) : (
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-gold/15 font-latin text-lg text-gold">
                    {(instructor.name || instructor.email).charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-display text-lg font-semibold">
                    {instructor.name || instructor.email}
                  </p>
                  <p className="font-body text-xs text-cream-faint" dir="ltr">
                    {instructor.email}
                  </p>
                  <p className="mt-1 font-body text-xs text-cream-dim">
                    {instructor.teacherProfile?.roleFr || "Formateur"}
                    {instructor.teacherProfile?.featured ? " · Accueil" : ""}
                  </p>
                  <p className="mt-1 font-body text-xs text-cream-faint">
                    {instructor._count.coursesTaught} cours
                  </p>
                </div>
              </div>
              <Link href={`/admin/instructors/${instructor.id}`} className={`${btnGhost} mt-4`}>
                {t(dash.admin.editUser, lang)}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-12 max-w-lg rounded-2xl border border-dashed border-ink-line p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Nouveau formateur</h2>
        <p className="mb-4 font-body text-sm text-cream-dim">
          Un compte est créé (ou promu) avec le rôle formateur. La personne se connecte ensuite par code email.
        </p>
        <form action={asFormAction(createInstructor)} className="space-y-3">
          <Field label="Nom">
            <input name="name" className={inputClass} />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required className={inputClass} dir="ltr" />
          </Field>
          <SaveButton label="Créer" pendingLabel="Création…" />
        </form>
      </section>
    </div>
  );
}
