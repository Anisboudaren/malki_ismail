import { socialIcons } from "@/app/components/ui/Icons";

export function TeacherSocials({
  instagram,
  facebook,
  tiktok,
  youtube,
}: {
  instagram?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
}) {
  const links = [
    instagram ? { href: instagram, icon: "instagram" as const, label: "Instagram" } : null,
    facebook ? { href: facebook, icon: "facebook" as const, label: "Facebook" } : null,
    tiktok ? { href: tiktok, icon: "tiktok" as const, label: "TikTok" } : null,
    youtube ? { href: youtube, icon: "youtube" as const, label: "YouTube" } : null,
  ].filter(Boolean) as { href: string; icon: keyof typeof socialIcons; label: string }[];

  if (!links.length) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {links.map((link) => {
        const Icon = socialIcons[link.icon];
        return (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            aria-label={link.label}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink-line text-cream-dim transition-colors hover:border-gold hover:text-gold"
          >
            <Icon className="h-4 w-4" />
          </a>
        );
      })}
    </div>
  );
}
