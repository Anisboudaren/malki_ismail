import Link from "next/link";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-user";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { Field, PageTitle, btnGhost, inputClass } from "@/app/components/dashboard/ui";
import { SaveButton } from "@/app/components/dashboard/SaveButton";
import { InstructorAvatarUpload } from "@/app/components/dashboard/InstructorAvatarUpload";
import { updateInstructor } from "@/app/actions/admin";
import { asFormAction } from "@/lib/form-action";

export default async function AdminInstructorEditor({ params }: { params: { id: string } }) {
  const admin = await requireRole(Role.ADMIN);
  const lang = (admin.locale === "ar" ? "ar" : "fr") as Locale;
  const instructor = await prisma.user.findUnique({
    where: { id: params.id },
    include: { teacherProfile: true, _count: { select: { coursesTaught: true } } },
  });
  if (!instructor || instructor.role !== Role.TEACHER) notFound();
  const profile = instructor.teacherProfile;
  const credentials = Array.isArray(profile?.credentials)
    ? (profile.credentials as { fr?: string }[]).map((row) => row.fr).filter(Boolean).join("\n")
    : "";
  const save = updateInstructor.bind(null, instructor.id);

  return (
    <div>
      <PageTitle
        title={instructor.name || instructor.email}
        kicker={t(dash.nav.instructors, lang)}
        action={
          <Link href="/admin/instructors" className={btnGhost}>
            ← {t(dash.nav.instructors, lang)}
          </Link>
        }
      />
      <p className="mb-6 font-body text-sm text-cream-dim">
        {instructor._count.coursesTaught} cours · ce profil alimente le site public.
      </p>
      <form action={asFormAction(save)} className="max-w-lg space-y-4">
        <Field label="Nom">
          <input name="name" defaultValue={instructor.name ?? ""} className={inputClass} />
        </Field>
        <InstructorAvatarUpload userId={instructor.id} currentUrl={instructor.avatarUrl} />
        <Field label="Avatar URL">
          <input name="avatarUrl" defaultValue={instructor.avatarUrl ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label="Rôle FR">
          <input name="roleFr" defaultValue={profile?.roleFr ?? ""} className={inputClass} />
        </Field>
        <Field label="Rôle AR">
          <input name="roleAr" defaultValue={profile?.roleAr ?? ""} className={inputClass} />
        </Field>
        <Field label="Bio FR">
          <textarea name="bioFr" defaultValue={profile?.bioFr ?? ""} rows={4} className={inputClass} />
        </Field>
        <Field label="Bio AR">
          <textarea name="bioAr" defaultValue={profile?.bioAr ?? ""} rows={4} className={inputClass} />
        </Field>
        <Field label="Credentials (une ligne = une puce)">
          <textarea name="credentials" defaultValue={credentials} rows={4} className={inputClass} />
        </Field>
        <Field label="Instagram">
          <input name="instagram" defaultValue={profile?.instagram ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label="Facebook">
          <input name="facebook" defaultValue={profile?.facebook ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label="TikTok">
          <input name="tiktok" defaultValue={profile?.tiktok ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label="YouTube">
          <input name="youtube" defaultValue={profile?.youtube ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <label className="flex min-h-11 items-center gap-2 font-body text-sm text-cream-dim">
          <input type="checkbox" name="featured" defaultChecked={profile?.featured ?? false} />
          Formateur mis en avant sur l’accueil
        </label>
        <SaveButton label={t(dash.save, lang)} />
      </form>
    </div>
  );
}
