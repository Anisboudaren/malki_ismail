"use client";

import { useState } from "react";
import { requestCourseAccess, submitGuestOrder } from "@/app/actions/orders";
import { btnClass, inputClass } from "@/app/components/dashboard/ui";
import { BusyLabel } from "@/app/components/ui/BusyLabel";
import { ArrowRight, User as UserIcon } from "@/app/components/ui/Icons";

export function EnrolCta({
  courseId,
  loggedIn,
  enrolLabel,
  wpHref,
  locale = "fr",
  defaultName = "",
  defaultWhatsapp = "",
  enrolled = false,
  pending = false,
  playerHref,
  courseSlug,
}: {
  courseId: string | null;
  loggedIn: boolean;
  enrolLabel: string;
  wpHref?: string;
  locale?: string;
  defaultName?: string;
  defaultWhatsapp?: string;
  enrolled?: boolean;
  pending?: boolean;
  playerHref?: string;
  courseSlug?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(pending);
  const [pendingSend, setPendingSend] = useState(false);
  const ar = locale === "ar";

  const confirmation = ar
    ? "تم إرسال الطلب. سنتواصل معك على واتساب لإتمام الدفع ثم نفتح الوصول."
    : "Demande envoyée. Nous vous contactons sur WhatsApp pour finaliser le paiement — l’accès s’ouvrira ensuite.";

  if (!courseId) {
    return wpHref ? (
      <a href={wpHref} className={`${btnClass} mt-6 w-full`}>
        {enrolLabel}
      </a>
    ) : null;
  }

  if (enrolled && playerHref) {
    return (
      <a href={playerHref} className={`${btnClass} mt-6 flex min-h-12 w-full items-center justify-center`}>
        {ar ? "فتح الدورة" : "Accéder au cours"}
      </a>
    );
  }

  if (done) {
    return (
      <p className="mt-6 rounded-2xl border border-gold/40 bg-gold/10 p-4 font-body text-sm leading-relaxed text-cream">
        {confirmation}
      </p>
    );
  }

  const showOwnerPath = !loggedIn && Boolean(courseSlug);
  const ownerCard = showOwnerPath ? (
    <>
      <div className="flex items-center gap-3 py-1" aria-hidden>
        <span className="h-px flex-1 bg-ink-line" />
        <span className="font-body text-xs uppercase tracking-wide text-cream-faint">
          {ar ? "أو" : "ou"}
        </span>
        <span className="h-px flex-1 bg-ink-line" />
      </div>
      <a
        href={`/login?next=${encodeURIComponent(`/student/courses/${courseSlug}`)}`}
        className="group flex min-h-14 w-full items-center gap-3 rounded-2xl border border-gold/60 bg-gold/5 px-4 py-3 text-start transition-colors duration-300 ease-cinema hover:border-gold hover:bg-gold/10"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
          <UserIcon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-body text-sm font-medium text-cream">
            {ar ? "لدي هذه الدورة بالفعل" : "J’ai déjà acheté cette formation"}
          </span>
          <span className="mt-0.5 block font-body text-xs text-cream-dim">
            {ar ? "سجّل الدخول لمشاهدة الدروس" : "Se connecter pour regarder les leçons"}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
      </a>
    </>
  ) : null;

  const newStudentHint = showOwnerPath ? (
    <p className="text-center font-body text-xs text-cream-faint">
      {ar
        ? "طالب جديد؟ اترك اسمك ورقم واتساب وسنتواصل معك."
        : "Nouveau ? Laissez votre nom et WhatsApp, on vous recontacte."}
    </p>
  ) : null;

  if (!open) {
    return (
      <div className="mt-6 space-y-3">
        <button type="button" className={`${btnClass} min-h-12 w-full`} onClick={() => setOpen(true)}>
          {loggedIn ? (ar ? "طلب الوصول" : "Demander l’accès") : enrolLabel}
        </button>
        {newStudentHint}
        {ownerCard}
      </div>
    );
  }

  return (
    <>
      <form
        className="mt-6 space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setPendingSend(true);
          setError(null);
          const data = new FormData(event.currentTarget);
          const result = loggedIn
            ? await requestCourseAccess(courseId, data)
            : await submitGuestOrder(courseId, data);
          setPendingSend(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setDone(true);
        }}
      >
        {showOwnerPath ? (
          <p className="font-body text-sm font-medium text-cream">
            {ar ? "تسجيل جديد" : "Nouvelle inscription"}
          </p>
        ) : null}
        <label className="block">
          <span className="font-body text-xs uppercase tracking-wide text-cream-faint">
            {ar ? "الاسم" : "Nom"}
          </span>
          <input
            name="name"
            required
            minLength={2}
            defaultValue={defaultName}
            className={`${inputClass} mt-2`}
          />
        </label>
        <label className="block">
          <span className="font-body text-xs uppercase tracking-wide text-cream-faint">
            WhatsApp
          </span>
          <input
            name="whatsapp"
            required
            minLength={8}
            inputMode="tel"
            placeholder="+213…"
            defaultValue={defaultWhatsapp}
            className={`${inputClass} mt-2`}
            dir="ltr"
          />
        </label>
        <p className="font-body text-xs leading-relaxed text-cream-faint">
          {ar
            ? "بعد الإرسال نتواصل معك على واتساب لإتمام الدفع. لن يُفتح الوصول قبل التأكيد."
            : "Après envoi, nous vous écrivons sur WhatsApp pour le paiement. Pas d’accès avant confirmation."}
        </p>
        {error ? <p className="font-body text-xs text-red-400">{error}</p> : null}
        <button
          type="submit"
          disabled={pendingSend}
          aria-busy={pendingSend}
          className={`${btnClass} min-h-12 w-full`}
        >
          {pendingSend ? (
            <BusyLabel>{ar ? "جاري الإرسال…" : "Envoi…"}</BusyLabel>
          ) : ar ? (
            "إرسال الطلب"
          ) : (
            "Envoyer la demande"
          )}
        </button>
      </form>
      {ownerCard ? <div className="mt-4 space-y-3">{ownerCard}</div> : null}
    </>
  );
}
