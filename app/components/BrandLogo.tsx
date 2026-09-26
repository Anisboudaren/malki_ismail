import Image from "next/image";

import { brand } from "@/content/content";

export const LOGO_WHITE = "/logos/malki-academy-white.png";
export const LOGO_DARK = "/logos/malki-academy-dark.png";
export const LOGO_FAVICON = "/logos/favicon malki-academy dark.png";

/** Native ratio of the white wordmark PNG (2370 × 716). */
const LOGO_ASPECT = 2370 / 716;

export function BrandLogo({
  variant = "white",
  className,
  height = 28,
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
      className={className ?? "h-7 w-auto"}
      style={{ height, width: "auto" }}
      priority={priority}
    />
  );
}
