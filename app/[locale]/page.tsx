import { notFound } from "next/navigation";

import { isLocale } from "@/lib/i18n";
import { getHomePageData } from "@/lib/home-page";
import { HomeBelowHero } from "../components/HomeBelowHero";
import VideoHero from "../components/VideoHero";

export const revalidate = 120;

export default async function Page({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();

  const { teacher, reviews, homeCategories, course } = await getHomePageData();

  return (
    <main>
      <VideoHero />
      <HomeBelowHero
        teacher={teacher}
        reviews={reviews}
        homeCategories={homeCategories}
        course={course}
      />
    </main>
  );
}
