import { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-user";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { Field, PageTitle, EmptyState, inputClass } from "@/app/components/dashboard/ui";
import { SaveButton } from "@/app/components/dashboard/SaveButton";
import { ConfirmSubmit } from "@/app/components/dashboard/ConfirmSubmit";
import { ImageUrlField } from "@/app/components/dashboard/ImageUrlField";
import { deleteCategory, saveCategory } from "@/app/actions/admin";
import { asFormAction } from "@/lib/form-action";

export default async function AdminCategories() {
  const user = await requireRole(Role.ADMIN);
  const lang = (user.locale === "ar" ? "ar" : "fr") as Locale;
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { courses: true } } },
  });

  return (
    <div>
      <PageTitle title={t(dash.nav.categories, lang)} />

      {categories.length === 0 ? (
        <EmptyState>{t(dash.empty.categories, lang)}</EmptyState>
      ) : (
        <ul className="space-y-6">
          {categories.map((category) => (
            <li key={category.slug} className="rounded-2xl border border-ink-line bg-ink-card p-5">
              <form action={asFormAction(saveCategory)} className="grid gap-3 md:grid-cols-2">
                <input type="hidden" name="slug" value={category.slug} />
                <Field label="Titre FR">
                  <input name="titleFr" required defaultValue={category.titleFr} className={inputClass} />
                </Field>
                <Field label="Titre AR">
                  <input name="titleAr" defaultValue={category.titleAr} className={inputClass} />
                </Field>
                <Field label="Description FR">
                  <textarea name="descriptionFr" defaultValue={category.descriptionFr} rows={2} className={inputClass} />
                </Field>
                <Field label="Description AR">
                  <textarea name="descriptionAr" defaultValue={category.descriptionAr} rows={2} className={inputClass} />
                </Field>
                <Field label="Intro page FR">
                  <textarea name="introFr" defaultValue={category.introFr} rows={2} className={inputClass} />
                </Field>
                <Field label="Intro page AR">
                  <textarea name="introAr" defaultValue={category.introAr} rows={2} className={inputClass} />
                </Field>
                <Field label="Statut">
                  <select name="status" defaultValue={category.status} className={inputClass}>
                    <option value="live">Disponible</option>
                    <option value="soon">Bientôt</option>
                    <option value="locked">Verrouillé</option>
                  </select>
                </Field>
                <Field label="Ordre">
                  <input name="sortOrder" type="number" defaultValue={category.sortOrder} className={inputClass} dir="ltr" />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Image">
                    <ImageUrlField name="image" label="Image de catégorie" defaultValue={category.image} />
                  </Field>
                </div>
                <label className="flex min-h-11 items-center gap-2 font-body text-sm text-cream-dim">
                  <input type="checkbox" name="showOnHome" defaultChecked={category.showOnHome} />
                  Afficher sur l’accueil
                </label>
                <p className="self-center font-body text-xs text-cream-faint">
                  {category._count.courses} cours · /{category.slug}
                </p>
                <div className="md:col-span-2">
                  <SaveButton label={t(dash.save, lang)} />
                </div>
              </form>
              <div className="mt-4">
                <ConfirmSubmit
                  action={deleteCategory.bind(null, category.slug)}
                  message={
                    category._count.courses > 0
                      ? `Cette catégorie a encore ${category._count.courses} cours. Déplacez-les avant de supprimer.`
                      : "Supprimer cette catégorie ?"
                  }
                  label={t(dash.admin.deleteCategory, lang)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-12 max-w-lg rounded-2xl border border-dashed border-ink-line p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Nouvelle catégorie</h2>
        <form action={asFormAction(saveCategory)} className="space-y-3">
          <Field label="Titre FR">
            <input name="titleFr" required className={inputClass} />
          </Field>
          <Field label="Titre AR">
            <input name="titleAr" className={inputClass} />
          </Field>
          <Field label="Slug (optionnel)">
            <input name="slug" placeholder="photographie" className={inputClass} dir="ltr" />
          </Field>
          <Field label="Description FR">
            <textarea name="descriptionFr" rows={2} className={inputClass} />
          </Field>
          <Field label="Description AR">
            <textarea name="descriptionAr" rows={2} className={inputClass} />
          </Field>
          <Field label="Intro FR">
            <textarea name="introFr" rows={2} className={inputClass} />
          </Field>
          <Field label="Intro AR">
            <textarea name="introAr" rows={2} className={inputClass} />
          </Field>
          <Field label="Statut">
            <select name="status" defaultValue="soon" className={inputClass}>
              <option value="live">Disponible</option>
              <option value="soon">Bientôt</option>
              <option value="locked">Verrouillé</option>
            </select>
          </Field>
          <Field label="Ordre">
            <input name="sortOrder" type="number" defaultValue={categories.length} className={inputClass} dir="ltr" />
          </Field>
          <Field label="Image">
            <ImageUrlField name="image" label="Image de catégorie" />
          </Field>
          <label className="flex min-h-11 items-center gap-2 font-body text-sm text-cream-dim">
            <input type="checkbox" name="showOnHome" defaultChecked />
            Afficher sur l’accueil
          </label>
          <SaveButton label="Créer" pendingLabel="Création…" />
        </form>
      </section>
    </div>
  );
}
