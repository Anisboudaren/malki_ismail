import Image from "next/image";

import { brand } from "@/content/content";

export const LOGO_WHITE = "/logos/full logo-malki-academy white.png";
export const LOGO_DARK = "/logos/full logo-malki-academy dark.png";
export const LOGO_FAVICON = "/logos/favicon malki-academy dark.png";

/** Native wordmark ratio after trimming the PNG padding (940 × 662). */
const LOGO_ASPECT = 940 / 662;

export function BrandLogo({
  variant = "white",
  className,
  height = 88,
  priority = false,
}: {
  variant?: "white" | "dark";
  className?: string;
  height?: number;
  priority?: boolean;
}) {
  const src = variant === "dark" ? LOGO_DARK : LOGO_WHITE;
  return (
    <Image
      src={src}
      alt={`${brand.name} ${brand.nameAccent}`}
      width={Math.round(height * LOGO_ASPECT)}
      height={height}
      className={className ?? "h-[5.5rem] w-auto"}
      style={{ height, width: "auto" }}
      priority={priority}
    />
  );
}
