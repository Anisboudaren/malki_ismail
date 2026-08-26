import { prisma } from "@/lib/prisma";
import {
  teacher as fallbackTeacher,
  testimonials as fallbackTestimonials,
  type Testimonial,
} from "@/content/content";
import type { L10n } from "@/lib/i18n";

export type PublicTeacher = typeof fallbackTeacher & {
  instagram?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
};

function mapProfile(profile: {
  roleFr: string;
  roleAr: string;
  bioFr: string;
  bioAr: string;
  credentials: unknown;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  youtube: string | null;
  user: { name: string | null; avatarUrl: string | null };
}): PublicTeacher {
  const credentials = Array.isArray(profile.credentials)
    ? (profile.credentials as { fr?: string; ar?: string }[])
        .filter((row) => row.fr || row.ar)
        .map((row) => ({ fr: row.fr ?? "", ar: row.ar ?? row.fr ?? "" }) satisfies L10n)
    : fallbackTeacher.credentials;

  return {
    ...fallbackTeacher,
    name: {
      fr: profile.user.name ?? fallbackTeacher.name.fr,
      ar: profile.user.name ?? fallbackTeacher.name.ar,
    } satisfies L10n,
    role: {
      fr: profile.roleFr || fallbackTeacher.role.fr,
      ar: profile.roleAr || fallbackTeacher.role.ar,
    } satisfies L10n,
    bio: {
      fr: profile.bioFr || fallbackTeacher.bio.fr,
      ar: profile.bioAr || fallbackTeacher.bio.ar,
    } satisfies L10n,
    credentials: credentials.length ? credentials : fallbackTeacher.credentials,
    portrait: profile.user.avatarUrl || fallbackTeacher.portrait,
    instagram: profile.instagram,
    facebook: profile.facebook,
    tiktok: profile.tiktok,
    youtube: profile.youtube,
  };
}

const profileInclude = { user: true } as const;

export async function getPublicTeacher(): Promise<PublicTeacher> {
  try {
    const featured = await prisma.teacherProfile.findFirst({
      where: { featured: true },
      include: profileInclude,
    });
    if (featured?.user) return mapProfile(featured);
    const profile = await prisma.teacherProfile.findFirst({
      include: profileInclude,
      orderBy: { updatedAt: "desc" },
    });
    if (profile?.user) return mapProfile(profile);
  } catch {
    return fallbackTeacher;
  }
  return fallbackTeacher;
}

export async function getPublicTeacherByUserId(userId: string): Promise<PublicTeacher> {
  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId },
      include: profileInclude,
    });
    if (profile?.user) return mapProfile(profile);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      return {
        ...fallbackTeacher,
        name: {
          fr: user.name ?? fallbackTeacher.name.fr,
          ar: user.name ?? fallbackTeacher.name.ar,
        },
        portrait: user.avatarUrl || fallbackTeacher.portrait,
      };
    }
  } catch {
    return fallbackTeacher;
  }
  return getPublicTeacher();
}

export async function getPublicTestimonials(): Promise<Testimonial[]> {
  try {
    const approved = await prisma.review.findMany({
      where: { approved: true, body: { not: "" } },
      include: { user: true, course: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    });
    if (!approved.length) return fallbackTestimonials;

    return approved.map((review, index) => ({
      quote: { fr: review.body, ar: review.body },
      name: {
        fr: review.user.name ?? review.user.email,
        ar: review.user.name ?? review.user.email,
      },
      role: {
        fr: review.course.titleFr,
        ar: review.course.titleAr,
      },
      avatar:
        review.user.avatarUrl ??
        fallbackTestimonials[index % fallbackTestimonials.length].avatar,
    }));
  } catch {
    return fallbackTestimonials;
  }
}
