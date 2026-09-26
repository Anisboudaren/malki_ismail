import { featuredCourse } from "@/content/content";
import { getHomeCategorySection } from "@/lib/home-categories";
import { getPublicCourse } from "@/lib/public-course";
import { getPublicTeacher, getPublicTestimonials } from "@/lib/public-data";

export async function getHomePageData() {
  const [teacher, reviews, homeCategories, course] = await Promise.all([
    getPublicTeacher(),
    getPublicTestimonials(),
    getHomeCategorySection(),
    getPublicCourse(featuredCourse.slug),
  ]);
  return { teacher, reviews, homeCategories, course: course ?? featuredCourse };
}
