import AmbientMusic from "./AmbientMusic";
import CategoryStrip from "./CategoryStrip";
import CourseSpotlight from "./CourseSpotlight";
import MarketplaceTeaser from "./MarketplaceTeaser";
import Pricing from "./Pricing";
import Stats from "./Stats";
import Testimonials from "./Testimonials";
import ValueProps from "./ValueProps";

import type { Category, Course } from "@/content/content";
import type { Testimonial } from "@/content/content";
import type { PublicTeacher } from "@/lib/public-data";

export function HomeBelowHero({
  teacher,
  reviews,
  homeCategories,
  course,
}: {
  teacher: PublicTeacher;
  reviews: Testimonial[];
  homeCategories: Category[] | null;
  course: Course;
}) {
  return (
    <>
      {/*
        Nav watches this to decide when to go solid. It has to live out here
        rather than inside the hero: swapping hero variants after mount would
        detach an observer bound to a node inside it.
      */}
      <div id="hero-end" aria-hidden className="h-px w-full" />
      {homeCategories && homeCategories.length > 0 ? (
        <CategoryStrip categories={homeCategories} />
      ) : null}
      <Stats />
      <CourseSpotlight teacher={teacher} course={course} />
      <ValueProps />
      <Testimonials items={reviews} />
      <MarketplaceTeaser />
      <Pricing course={course} />
      <AmbientMusic />
    </>
  );
}
