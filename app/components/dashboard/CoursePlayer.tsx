"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import {
  markLessonComplete,
  recordLessonView,
  saveLessonNote,
  saveLessonWatch,
} from "@/app/actions/student";
import { pick } from "@/lib/dashboard-nav";
import { dash } from "@/content/dashboard";
import { t, type Locale } from "@/lib/i18n";
import { ArrowLeft, ArrowRight } from "@/app/components/ui/Icons";
import { btnClass, btnGhost } from "./ui";
import { LessonPlayer } from "./LessonPlayer";

type LessonRow = {
  id: string;
  titleFr: string;
  titleAr: string;
  videoUrl: string | null;
  publitioId?: string | null;
  completed: boolean;
  note: string;
  moduleTitle: string;
  watchedPct: number;
  positionSec: number;
};

const AUTO_COMPLETE_PCT = 95;
const SAVE_EVERY_MS = 10_000;

export function CoursePlayer({
  courseId,
  courseTitle,
  lessons,
  initialLessonId,
  locale,
}: {
  courseId: string;
  courseTitle: string;
  lessons: LessonRow[];
  initialLessonId?: string;
  locale: string;
}) {
  const lang = (locale === "ar" ? "ar" : "fr") as Locale;
  const [open, setOpen] = useState(false);
  const [currentId, setCurrentId] = useState(initialLessonId ?? lessons[0]?.id);
  const [done, setDone] = useState(() => new Set(lessons.filter((l) => l.completed).map((l) => l.id)));
  const [watched, setWatched] = useState<Record<string, number>>(() =>
    Object.fromEntries(lessons.map((l) => [l.id, l.completed ? Math.max(l.watchedPct, 100) : l.watchedPct])),
  );
  const [ended, setEnded] = useState(false);
  const positions = useRef<Record<string, number>>(
    Object.fromEntries(lessons.map((l) => [l.id, l.positionSec])),
  );
  const lastSave = useRef<{ id: string; at: number }>({ id: "", at: 0 });
  const live = useRef<{ id: string; pct: number; pos: number } | null>(null);
  const completeSent = useRef(new Set(lessons.filter((l) => l.completed).map((l) => l.id)));

  const index = Math.max(0, lessons.findIndex((lesson) => lesson.id === currentId));
  const current = lessons[index];
  const prev = index > 0 ? lessons[index - 1] : null;
  const next = index < lessons.length - 1 ? lessons[index + 1] : null;
  const [note, setNote] = useState(current?.note ?? "");
  const [pending, startTransition] = useTransition();
  const isDone = current ? done.has(current.id) : false;

  const persist = useCallback(
    (force: boolean) => {
      const snap = live.current;
      if (!snap) return;
      const now = Date.now();
      const crossed = snap.pct >= AUTO_COMPLETE_PCT && !completeSent.current.has(snap.id);
      const recent = lastSave.current.id === snap.id && now - lastSave.current.at < SAVE_EVERY_MS;
      if (!force && !crossed && recent) return;
      lastSave.current = { id: snap.id, at: now };
      if (crossed) completeSent.current.add(snap.id);
      const pos = snap.pct >= AUTO_COMPLETE_PCT ? 0 : snap.pos;
      void saveLessonWatch(snap.id, courseId, snap.pct, pos).then((result) => {
        if (result?.completed) setDone((prevDone) => new Set(prevDone).add(snap.id));
      });
    },
    [courseId],
  );

  useEffect(() => {
    setNote(current?.note ?? "");
    setEnded(false);
    if (current) void recordLessonView(current.id, courseId);
  }, [current?.id, courseId, current]);

  useEffect(() => {
    const flush = () => persist(true);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
      live.current = null;
    };
  }, [current?.id, persist]);

  if (!current) {
    return <p className="font-body text-sm text-cream-dim">{t(dash.empty.courses, lang)}</p>;
  }

  const goTo = (lessonId: string) => {
    setCurrentId(lessonId);
    setOpen(false);
  };

  const onProgress = (pct: number, positionSec: number) => {
    const id = current.id;
    positions.current[id] = positionSec;
    live.current = { id, pct, pos: positionSec };
    setWatched((prevWatched) => (pct > (prevWatched[id] ?? 0) ? { ...prevWatched, [id]: pct } : prevWatched));
    if (pct >= AUTO_COMPLETE_PCT) setDone((prevDone) => (prevDone.has(id) ? prevDone : new Set(prevDone).add(id)));
    persist(false);
  };

  const list = (
    <ol className="space-y-1">
      {lessons.map((lesson) => {
        const pct = Math.min(100, watched[lesson.id] ?? 0);
        const lessonDone = done.has(lesson.id);
        return (
          <li key={lesson.id}>
            <button
              type="button"
              onClick={() => goTo(lesson.id)}
              className={`flex min-h-11 w-full flex-col justify-center gap-1.5 rounded-xl px-3 py-2 text-start font-body text-sm ${
                lesson.id === current.id ? "bg-ink-card text-cream" : "text-cream-dim"
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span>{pick(lesson.titleFr, lesson.titleAr, locale)}</span>
                {lessonDone ? (
                  <span className="text-gold">✓</span>
                ) : pct > 0 ? (
                  <span className="shrink-0 font-latin text-xs tabular-nums text-cream-faint">{pct}%</span>
                ) : null}
              </span>
              {pct > 0 && !lessonDone ? (
                <span className="block h-0.5 w-full overflow-hidden rounded-full bg-ink-line" aria-hidden>
                  <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ol>
  );

  const startAt = done.has(current.id) ? 0 : positions.current[current.id] ?? 0;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight">{courseTitle}</h1>
        <p className="mt-1 font-body text-sm text-cream-dim">
          {pick(current.titleFr, current.titleAr, locale)}
        </p>
        <div
          className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-ink-line bg-black"
          dir="ltr"
        >
          {current.videoUrl ? (
            <LessonPlayer
              key={current.id}
              src={current.videoUrl}
              publitioId={current.publitioId}
              title={pick(current.titleFr, current.titleAr, locale)}
              fill
              startAt={startAt}
              onProgress={onProgress}
              onPause={() => persist(true)}
              onEnded={() => {
                persist(true);
                setEnded(true);
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center font-body text-sm text-cream-dim">
              Vidéo pas encore liée. Choisissez un fichier dans la bibliothèque ou téléversez-en un.
            </div>
          )}
          {ended && next ? (
            <div className="absolute inset-x-0 bottom-14 flex justify-center px-4" dir={lang === "ar" ? "rtl" : "ltr"}>
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-line bg-ink/90 px-4 py-3 shadow-xl backdrop-blur">
                <span className="font-body text-sm text-cream-dim">{t(dash.student.lessonEnded, lang)}</span>
                <button type="button" className={btnClass} onClick={() => goTo(next.id)}>
                  {t(dash.student.nextLesson, lang)}
                  <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="mt-4 flex items-stretch gap-2">
          <button
            type="button"
            disabled={!prev}
            onClick={() => prev && goTo(prev.id)}
            className={`${btnGhost} min-w-0 flex-1 disabled:opacity-40`}
          >
            <ArrowLeft className="me-2 h-4 w-4 shrink-0 rtl:rotate-180" />
            <span className="min-w-0 truncate">
              {prev ? pick(prev.titleFr, prev.titleAr, locale) : t(dash.student.prevLesson, lang)}
            </span>
          </button>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && goTo(next.id)}
            className={`${btnGhost} min-w-0 flex-1 disabled:opacity-40`}
          >
            <span className="min-w-0 truncate">
              {next ? pick(next.titleFr, next.titleAr, locale) : t(dash.student.nextLesson, lang)}
            </span>
            <ArrowRight className="ms-2 h-4 w-4 shrink-0 rtl:rotate-180" />
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending || isDone}
            className={btnClass}
            onClick={() =>
              startTransition(async () => {
                await markLessonComplete(current.id, courseId);
                completeSent.current.add(current.id);
                setDone((prevDone) => new Set(prevDone).add(current.id));
              })
            }
          >
            {isDone ? t(dash.student.done, lang) : t(dash.student.markDone, lang)}
          </button>
          <button type="button" className={`${btnGhost} lg:hidden`} onClick={() => setOpen(true)}>
            {t(dash.student.lessons, lang)}
          </button>
        </div>
        <label className="mt-6 block">
          <span className="font-body text-xs uppercase tracking-ultrawide text-gold-muted">
            {t(dash.student.notes, lang)}
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            onBlur={() => void saveLessonNote(current.id, note)}
            rows={5}
            className="mt-2 w-full rounded-xl border border-ink-line bg-ink-card p-4 font-body text-sm text-cream outline-none focus:border-gold-muted"
          />
        </label>
      </div>

      <aside className="hidden lg:block">
        <p className="mb-3 font-body text-xs uppercase tracking-ultrawide text-gold-muted">
          {t(dash.student.lessons, lang)}
        </p>
        {list}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-ink/70"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl border-t border-ink-line bg-ink-soft p-4 pb-8">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink-line" />
            {list}
          </div>
        </div>
      ) : null}
    </div>
  );
}
