import Link from "next/link";
import type { Role } from "@prisma/client";

import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import {
  USER_ROLES,
  usersListHref,
  type UserStatusFilter,
} from "@/lib/users-filter";
import { btnGhost, inputClass } from "@/app/components/dashboard/ui";
import { Info } from "@/app/components/ui/Icons";

const chip = (active: boolean) =>
  active
    ? `${btnGhost} border-gold text-gold`
    : btnGhost;

export function UsersFilterBar({
  q,
  role,
  status,
  total,
  lang,
}: {
  q: string;
  role?: Role;
  status: UserStatusFilter;
  total: number;
  lang: Locale;
}) {
  const filtered = Boolean(q || role || status !== "all");
  const results =
    total === 1
      ? t(dash.usersUi.resultOne, lang)
      : t(dash.usersUi.results, lang).replace("{n}", String(total));

  const hint = t(dash.usersUi.searchHint, lang);

  return (
    <div className="mb-6 space-y-4">
      <form method="get" action="/admin/users" className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {role ? <input type="hidden" name="role" value={role} /> : null}
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <label className="sr-only" htmlFor="users-q">
          {t(dash.usersUi.search, lang)}
        </label>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            id="users-q"
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder={t(dash.usersUi.search, lang)}
            className={`${inputClass} min-w-0 flex-1`}
            autoComplete="off"
          />
          <span className="group relative shrink-0">
            <button
              type="button"
              aria-label={hint}
              aria-describedby="users-search-hint"
              className="grid h-11 w-11 place-items-center rounded-full border border-ink-line text-cream-dim transition-colors duration-300 ease-cinema hover:border-gold-muted hover:text-gold focus-visible:border-gold focus-visible:text-gold"
            >
              <Info className="h-4 w-4" aria-hidden />
            </button>
            <span
              id="users-search-hint"
              role="tooltip"
              className="pointer-events-none absolute end-0 bottom-[calc(100%+0.5rem)] z-20 w-64 rounded-xl border border-ink-line bg-ink-card px-3 py-2 font-body text-xs leading-relaxed text-cream opacity-0 shadow-[0_8px_24px_rgb(0_0_0/0.35)] transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
            >
              {hint}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={btnGhost}>
            {t(dash.usersUi.searchBtn, lang)}
          </button>
          {filtered ? (
            <Link href="/admin/users" className={btnGhost}>
              {t(dash.usersUi.clear, lang)}
            </Link>
          ) : null}
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-body text-[0.65rem] uppercase tracking-widest text-cream-faint">
          {t(dash.usersUi.role, lang)}
        </span>
        <Link href={usersListHref(q, undefined, status)} className={chip(!role)}>
          {t(dash.usersUi.all, lang)}
        </Link>
        {USER_ROLES.map((value) => (
          <Link key={value} href={usersListHref(q, value, status)} className={chip(role === value)}>
            {t(dash.usersUi[value], lang)}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-body text-[0.65rem] uppercase tracking-widest text-cream-faint">
          {t(dash.usersUi.status, lang)}
        </span>
        <Link href={usersListHref(q, role, "all")} className={chip(status === "all")}>
          {t(dash.usersUi.all, lang)}
        </Link>
        <Link href={usersListHref(q, role, "active")} className={chip(status === "active")}>
          {t(dash.usersUi.active, lang)}
        </Link>
        <Link href={usersListHref(q, role, "suspended")} className={chip(status === "suspended")}>
          {t(dash.usersUi.suspended, lang)}
        </Link>
      </div>

      <p className="font-body text-sm text-cream-dim">{results}</p>
    </div>
  );
}
