"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { OrderSource, OrderStatus, Role } from "@prisma/client";

import { requireRole } from "@/lib/require-user";
import { prisma } from "@/lib/prisma";
import { issueLoginCode } from "@/lib/auth-session";
import { sendLoginCodeEmail } from "@/lib/email";
import { isLocale } from "@/lib/i18n";
import { flash } from "@/lib/save-result";
import { activateEnrollment, createBillingOrder } from "@/lib/access";
import { slugify } from "@/lib/lms";

export async function setUserRole(userId: string, role: Role) {
  await requireRole(Role.ADMIN);
  await prisma.user.update({ where: { id: userId }, data: { role } });
  if (role === Role.TEACHER) {
    await prisma.teacherProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/instructors");
}

export async function setSuspended(userId: string, suspended: boolean) {
  await requireRole(Role.ADMIN);
  await prisma.user.update({ where: { id: userId }, data: { suspended } });
  if (suspended) {
    await prisma.session.deleteMany({ where: { userId } });
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
}

export async function setCoursePublished(courseId: string, published: boolean) {
  await requireRole(Role.ADMIN);
  const course = await prisma.course.update({
    where: { id: courseId },
    data: { published, submitted: published ? false : undefined },
  });
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/fr");
  revalidatePath("/ar");
  revalidatePath(`/fr/courses/${course.slug}`);
  revalidatePath(`/ar/courses/${course.slug}`);
}

export async function setReviewApproved(reviewId: string, approved: boolean) {
  await requireRole(Role.ADMIN);
  await prisma.review.update({ where: { id: reviewId }, data: { approved } });
  revalidatePath("/admin/testimonials");
  revalidatePath("/fr");
  revalidatePath("/ar");
}

export async function forceLogout(sessionId: string) {
  await requireRole(Role.ADMIN);
  await prisma.session.delete({ where: { id: sessionId } });
  revalidatePath("/admin/sessions");
}

export async function enrollStudent(formData: FormData) {
  const admin = await requireRole(Role.ADMIN);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const courseId = String(formData.get("courseId") ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !courseId) return;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { priceDzd: true },
  });
  await activateEnrollment(user.id, courseId);
  const existing = await prisma.order.findFirst({
    where: { userId: user.id, courseId, status: { in: [OrderStatus.PAID, OrderStatus.COMP] } },
  });
  if (!existing) {
    await createBillingOrder({
      name: user.name || user.email,
      whatsapp: user.whatsapp,
      email: user.email,
      courseId,
      userId: user.id,
      status: OrderStatus.COMP,
      source: OrderSource.MANUAL_GRANT,
      amountDzd: course?.priceDzd ?? 0,
      confirmedById: admin.id,
    });
  }
  revalidatePath("/admin/courses");
  revalidatePath("/admin/users");
  revalidatePath("/admin/billing");
}

export async function saveCategory(formData: FormData) {
  await requireRole(Role.ADMIN);
  const titleFr = String(formData.get("titleFr") ?? "").trim();
  const slug =
    String(formData.get("slug") ?? "").trim() || slugify(titleFr);
  if (!slug || !titleFr) return flash({ ok: false, message: "Titre FR et slug requis." });
  const titleAr = String(formData.get("titleAr") ?? slug);
  const descriptionFr = String(formData.get("descriptionFr") ?? "");
  const descriptionAr = String(formData.get("descriptionAr") ?? "");
  const introFr = String(formData.get("introFr") ?? "");
  const introAr = String(formData.get("introAr") ?? "");
  const sortOrder = Number(formData.get("sortOrder")) || 0;
  const showOnHome = formData.get("showOnHome") === "on";
  const status = String(formData.get("status") ?? "soon");
  const image = String(formData.get("image") ?? "").trim() || null;
  await prisma.category.upsert({
    where: { slug },
    create: {
      slug,
      titleFr,
      titleAr,
      descriptionFr,
      descriptionAr,
      introFr,
      introAr,
      sortOrder,
      showOnHome,
      status,
      image,
    },
    update: {
      titleFr,
      titleAr,
      descriptionFr,
      descriptionAr,
      introFr,
      introAr,
      sortOrder,
      showOnHome,
      status,
      image,
    },
  });
  revalidatePath("/admin/categories");
  revalidatePath("/admin/courses");
  revalidatePath("/fr");
  revalidatePath("/ar");
  revalidatePath(`/fr/categories/${slug}`);
  revalidatePath(`/ar/categories/${slug}`);
  return flash({ ok: true, message: "Catégorie enregistrée." });
}

export async function deleteCategory(slug: string) {
  await requireRole(Role.ADMIN);
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { _count: { select: { courses: true } } },
  });
  if (!category) return flash({ ok: false, message: "Catégorie introuvable." });
  if (category._count.courses > 0) {
    return flash({
      ok: false,
      message: `Impossible : ${category._count.courses} cours utilisent encore cette catégorie.`,
    });
  }
  await prisma.category.delete({ where: { slug } });
  revalidatePath("/admin/categories");
  revalidatePath("/admin/courses");
  revalidatePath("/fr");
  revalidatePath("/ar");
  return flash({ ok: true, message: "Catégorie supprimée." });
}

export async function setShowCategorySection(show: boolean) {
  await requireRole(Role.ADMIN);
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    create: { id: "default", showCategorySection: show },
    update: { showCategorySection: show },
  });
  revalidatePath("/admin/courses");
  revalidatePath("/fr");
  revalidatePath("/ar");
}

export async function setCategoryShowOnHome(slug: string, showOnHome: boolean) {
  await requireRole(Role.ADMIN);
  await prisma.category.update({ where: { slug }, data: { showOnHome } });
  revalidatePath("/admin/courses");
  revalidatePath("/fr");
  revalidatePath("/ar");
}

export async function updateAdminUser(userId: string, formData: FormData) {
  await requireRole(Role.ADMIN);
  const name = String(formData.get("name") ?? "").trim() || null;
  const whatsapp = String(formData.get("whatsapp") ?? "").trim() || null;
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim() || null;
  const localeRaw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(localeRaw) ? localeRaw : "fr";
  const role = String(formData.get("role") ?? "") as Role;
  const suspended = formData.get("suspended") === "on";
  if (!["ADMIN", "TEACHER", "STUDENT", "CONFIRMATRICE"].includes(role)) {
    return flash({ ok: false, message: "Rôle invalide." });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      name,
      whatsapp,
      avatarUrl,
      image: avatarUrl,
      locale,
      role,
      suspended,
    },
  });
  if (role === Role.TEACHER) {
    await prisma.teacherProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }
  if (suspended) {
    await prisma.session.deleteMany({ where: { userId } });
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return flash({ ok: true, message: "Enregistré." });
}

export async function resetUserAccess(userId: string) {
  await requireRole(Role.ADMIN);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;

  await prisma.session.deleteMany({ where: { userId } });
  await prisma.verificationCode.deleteMany({ where: { email: user.email } });

  const issued = await issueLoginCode(user.email, { skipRateLimit: true });
  if (!issued.ok) return;

  await sendLoginCodeEmail(user.email, issued.code);
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/sessions");
}

export async function syncUserCourses(userId: string, formData: FormData) {
  const admin = await requireRole(Role.ADMIN);
  const selected = new Set(formData.getAll("courseId").map(String));
  const published = await prisma.course.findMany({
    where: { published: true },
    select: { id: true },
  });
  const current = await prisma.enrollment.findMany({
    where: { userId },
    select: { courseId: true },
  });
  const currentIds = new Set(current.map((row) => row.courseId));

  const toGrant = published.filter((course) => selected.has(course.id) && !currentIds.has(course.id));
  const publishedIds = new Set(published.map((course) => course.id));
  const toRevoke = current.filter(
    (row) => publishedIds.has(row.courseId) && !selected.has(row.courseId),
  );

  const student = await prisma.user.findUnique({ where: { id: userId } });
  const prices = await prisma.course.findMany({
    where: { id: { in: toGrant.map((course) => course.id) } },
    select: { id: true, priceDzd: true },
  });
  const priceById = new Map(prices.map((row) => [row.id, row.priceDzd ?? 0]));

  await prisma.$transaction([
    ...toGrant.map((course) =>
      prisma.enrollment.create({ data: { userId, courseId: course.id } }),
    ),
    ...toRevoke.map((row) =>
      prisma.enrollment.delete({
        where: { userId_courseId: { userId, courseId: row.courseId } },
      }),
    ),
  ]);

  for (const course of toGrant) {
    await createBillingOrder({
      name: student?.name || student?.email || "Élève",
      whatsapp: student?.whatsapp,
      email: student?.email,
      courseId: course.id,
      userId,
      status: OrderStatus.COMP,
      source: OrderSource.MANUAL_GRANT,
      amountDzd: priceById.get(course.id) ?? 0,
      confirmedById: admin.id,
    });
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/billing");
  revalidatePath("/student");
  return flash({ ok: true, message: "Enregistré." });
}

export async function deleteUser(userId: string) {
  const admin = await requireRole(Role.ADMIN);
  if (admin.id === userId) {
    return flash({ ok: false, message: "Vous ne pouvez pas supprimer votre propre compte." });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { _count: { select: { coursesTaught: true } } },
  });
  if (!user) return flash({ ok: false, message: "Utilisateur introuvable." });

  if (user.role === Role.ADMIN) {
    const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
    if (adminCount <= 1) {
      return flash({ ok: false, message: "Impossible de supprimer le dernier administrateur." });
    }
  }

  if (user._count.coursesTaught > 0) {
    return flash({
      ok: false,
      message: "Ce formateur a encore des cours. Réassignez-les avant de supprimer le compte.",
    });
  }

  await prisma.verificationCode.deleteMany({ where: { email: user.email } });
  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/admin/users");
  revalidatePath("/admin/billing");
  revalidatePath("/admin/sessions");
  flash({ ok: true, message: "Compte supprimé." });
  redirect("/admin/users");
}

function parseCredentials(formData: FormData) {
  return String(formData.get("credentials") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({ fr: line, ar: line }));
}

export async function createInstructor(formData: FormData) {
  await requireRole(Role.ADMIN);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  if (!email) return flash({ ok: false, message: "Email requis." });

  const existing = await prisma.user.findUnique({ where: { email } });
  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { role: Role.TEACHER, name: name || existing.name },
      })
    : await prisma.user.create({
        data: {
          email,
          name: name || null,
          role: Role.TEACHER,
          emailVerified: new Date(),
        },
      });

  await prisma.teacherProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id },
    update: {},
  });
  revalidatePath("/admin/instructors");
  revalidatePath("/admin/users");
  redirect(`/admin/instructors/${user.id}`);
}

export async function updateInstructor(userId: string, formData: FormData) {
  await requireRole(Role.ADMIN);
  const name = String(formData.get("name") ?? "").trim() || null;
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim() || null;
  const featured = formData.get("featured") === "on";
  const credentials = parseCredentials(formData);

  await prisma.user.update({
    where: { id: userId },
    data: { name, avatarUrl, image: avatarUrl, role: Role.TEACHER },
  });
  if (featured) {
    await prisma.teacherProfile.updateMany({ data: { featured: false } });
  }
  await prisma.teacherProfile.upsert({
    where: { userId },
    create: {
      userId,
      bioFr: String(formData.get("bioFr") ?? ""),
      bioAr: String(formData.get("bioAr") ?? ""),
      roleFr: String(formData.get("roleFr") ?? ""),
      roleAr: String(formData.get("roleAr") ?? ""),
      credentials,
      instagram: String(formData.get("instagram") ?? "").trim() || null,
      facebook: String(formData.get("facebook") ?? "").trim() || null,
      tiktok: String(formData.get("tiktok") ?? "").trim() || null,
      youtube: String(formData.get("youtube") ?? "").trim() || null,
      featured,
    },
    update: {
      bioFr: String(formData.get("bioFr") ?? ""),
      bioAr: String(formData.get("bioAr") ?? ""),
      roleFr: String(formData.get("roleFr") ?? ""),
      roleAr: String(formData.get("roleAr") ?? ""),
      credentials,
      instagram: String(formData.get("instagram") ?? "").trim() || null,
      facebook: String(formData.get("facebook") ?? "").trim() || null,
      tiktok: String(formData.get("tiktok") ?? "").trim() || null,
      youtube: String(formData.get("youtube") ?? "").trim() || null,
      featured,
    },
  });
  revalidatePath("/admin/instructors");
  revalidatePath(`/admin/instructors/${userId}`);
  revalidatePath("/fr");
  revalidatePath("/ar");
  return flash({ ok: true, message: "Formateur enregistré." });
}

export async function setInstructorAvatar(userId: string, url: string) {
  await requireRole(Role.ADMIN);
  await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: url, image: url },
  });
  revalidatePath("/admin/instructors");
  revalidatePath(`/admin/instructors/${userId}`);
  revalidatePath("/fr");
  revalidatePath("/ar");
}
