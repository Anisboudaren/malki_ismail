import {
  categories as staticCategories,
  type Category,
  type CategoryStatus,
} from "@/content/content";
import { prisma } from "@/lib/prisma";

const statusLabel: Record<CategoryStatus, Category["statusLabel"]> = {
  live: { fr: "Disponible", ar: "متاح" },
  soon: { fr: "Bientôt", ar: "قريباً" },
  locked: { fr: "Verrouillé", ar: "مقفل" },
};

const FALLBACK_IMAGE =
  staticCategories[0]?.image ||
  "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=70";

function asStatus(value: string | null | undefined): CategoryStatus {
  if (value === "live" || value === "soon" || value === "locked") return value;
  return "soon";
}

export type CategoryRow = {
  slug: string;
  titleFr: string;
  titleAr: string;
  descriptionFr?: string;
  descriptionAr?: string;
  introFr?: string;
  introAr?: string;
  status: string;
  image: string | null;
  _count?: { courses: number };
};

export function toHomeCategory(row: CategoryRow): Category {
  const fallback = staticCategories.find((category) => category.id === row.slug);
  const status = asStatus(row.status || fallback?.status);
  const published = row._count?.courses;
  const courseCount =
    typeof published === "number"
      ? published === 1
        ? { fr: "1 formation", ar: "دورة واحدة" }
        : published > 1
          ? { fr: `${published} formations`, ar: `${published} دورات` }
          : { fr: status === "live" ? "Bientôt" : "—", ar: status === "live" ? "قريباً" : "—" }
      : fallback?.courseCount ?? { fr: "", ar: "" };
  return {
    id: row.slug,
    title: { fr: row.titleFr, ar: row.titleAr },
    description: {
      fr: row.descriptionFr || fallback?.description.fr || "",
      ar: row.descriptionAr || fallback?.description.ar || "",
    },
    status,
    statusLabel: fallback?.statusLabel ?? statusLabel[status],
    courseCount,
    image: row.image || fallback?.image || FALLBACK_IMAGE,
    intro: {
      fr: row.introFr || fallback?.intro.fr || row.descriptionFr || "",
      ar: row.introAr || fallback?.intro.ar || row.descriptionAr || "",
    },
  };
}

export async function getHomeCategorySection() {
  try {
    const settings =
      (await prisma.siteSettings.findUnique({ where: { id: "default" } })) ??
      (await prisma.siteSettings.create({ data: { id: "default" } }));

    if (!settings.showCategorySection) return null;

    const rows = await prisma.category.findMany({
      where: { showOnHome: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { courses: { where: { published: true } } } } },
    });

    if (rows.length === 0) {
      const any = await prisma.category.count();
      if (any === 0) return staticCategories;
      return [];
    }

    return rows.map(toHomeCategory);
  } catch {
    return staticCategories;
  }
}

export async function getPublicCategory(slug: string): Promise<Category | null> {
  try {
    const row = await prisma.category.findUnique({
      where: { slug },
      include: { _count: { select: { courses: { where: { published: true } } } } },
    });
    if (row) return toHomeCategory(row);
  } catch {
    /* fall through */
  }
  return staticCategories.find((category) => category.id === slug) ?? null;
}

export async function listPublicCategorySlugs() {
  try {
    const rows = await prisma.category.findMany({
      where: { status: { not: "locked" } },
      select: { slug: true },
    });
    if (rows.length) return rows.map((row) => row.slug);
  } catch {
    /* fall through */
  }
  return staticCategories.filter((category) => category.status !== "locked").map((category) => category.id);
}
