import { notFound } from "next/navigation";

import { isLocale } from "@/lib/i18n";
import { getHomePageData } from "@/lib/home-page";
import { HomeBelowHero } from "../../components/HomeBelowHero";
import Hero from "../../components/Hero";

export const revalidate = 120;

/** Previous scroll-sequence homepage. Kept for comparison; not linked in nav. */
export default async function HomeOnePage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();

  const { teacher, reviews, homeCategories, course } = await getHomePageData();

  return (
    <main>
      <Hero />
      <HomeBelowHero
        teacher={teacher}
        reviews={reviews}
        homeCategories={homeCategories}
        course={course}
      />
    </main>
  );
}
