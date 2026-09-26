"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ALL_ORDER_STATUSES, orderStatusLabel } from "@/lib/order-status";
import { BusyLabel } from "@/app/components/ui/BusyLabel";
import { Close } from "@/app/components/ui/Icons";
import type { Locale } from "@/lib/i18n";

const SEARCH_DELAY_MS = 300;
const selectClass =
  "min-h-11 rounded-full border border-ink-line bg-ink px-4 font-body text-sm text-cream";

export function OrdersFilterBar({
  status,
  courseId,
  query,
  courses,
  lang,
  children,
}: {
  status: string;
  courseId?: string;
  query: string;
  courses: { id: string; titleFr: string }[];
  lang: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(query);
  const timer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== inputRef.current) setText(query);
  }, [query]);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const apply = (changes: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    if (params.get("status") === "open") params.delete("status");
    params.delete("page");
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  const onSearch = (value: string) => {
    setText(value);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => apply({ q: value.trim() }), SEARCH_DELAY_MS);
  };

  const clearSearch = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setText("");
    apply({ q: "" });
  };

  const ar = lang === "ar";

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-sm">
          <input
            ref={inputRef}
            type="search"
            value={text}
            onChange={(event) => onSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                if (timer.current) window.clearTimeout(timer.current);
                apply({ q: text.trim() });
              }
            }}
            placeholder={ar ? "بحث: اسم، بريد، واتساب، دورة…" : "Rechercher : nom, email, WhatsApp, cours…"}
            aria-label={ar ? "بحث في الطلبات" : "Rechercher dans les commandes"}
            className={`${selectClass} w-full pe-10 [&::-webkit-search-cancel-button]:hidden`}
          />
          {text ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={ar ? "مسح البحث" : "Effacer la recherche"}
              className="absolute inset-y-0 end-1 my-auto flex h-9 w-9 items-center justify-center rounded-full text-cream-faint hover:text-cream"
            >
              <Close className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <select
          value={status}
          onChange={(event) => apply({ status: event.target.value })}
          className={selectClass}
        >
          <option value="open">À traiter</option>
          <option value="all">Tous les statuts</option>
          {ALL_ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {orderStatusLabel(value, lang)}
            </option>
          ))}
        </select>
        <select
          value={courseId ?? ""}
          onChange={(event) => apply({ course: event.target.value })}
          className={selectClass}
        >
          <option value="">Tous les cours</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.titleFr}
            </option>
          ))}
        </select>
        {pending ? (
          <span className="font-body text-xs text-cream-faint" aria-live="polite">
            <BusyLabel>{ar ? "جارٍ التحميل…" : "Chargement…"}</BusyLabel>
          </span>
        ) : null}
      </div>
      <div
        aria-busy={pending}
        className={`transition-opacity duration-200 ${pending ? "pointer-events-none opacity-50" : ""}`}
      >
        {children}
      </div>
    </>
  );
}
