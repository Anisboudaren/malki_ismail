"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import type { OrderStatus } from "@prisma/client";

import { revertOrderAccess, updateOrderPipeline } from "@/app/actions/orders";
import { inputClass } from "@/app/components/dashboard/ui";
import { ArrowDown } from "@/app/components/ui/Icons";
import { BusyLabel } from "@/app/components/ui/BusyLabel";
import {
  AGENT_PIPELINE_STATUSES,
  AGENT_SETTABLE_STATUSES,
  orderStatusClass,
  orderStatusLabel,
} from "@/lib/order-status";
import type { Locale } from "@/lib/i18n";

export function OrderStatusBadge({
  status,
  lang,
}: {
  status: OrderStatus;
  lang: Locale;
}) {
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-full border px-3 font-body text-xs font-medium ${orderStatusClass(status)}`}
    >
      {orderStatusLabel(status, lang)}
    </span>
  );
}

const REVERT_OPTIONS: OrderStatus[] = ["PENDING", "CANCELED", "REFUNDED"];

export function OrderStatusSelect({
  orderId,
  status,
  needsEmail,
  lang,
  isAdmin = false,
}: {
  orderId: string;
  status: OrderStatus;
  needsEmail: boolean;
  lang: Locale;
  isAdmin?: boolean;
}) {
  const revertable = isAdmin && (status === "PAID" || status === "COMP");
  const editable = revertable || AGENT_PIPELINE_STATUSES.includes(status);
  if (!editable) {
    return <OrderStatusBadge status={status} lang={lang} />;
  }

  return (
    <StatusMenu
      orderId={orderId}
      status={status}
      needsEmail={needsEmail}
      lang={lang}
      revert={revertable}
    />
  );
}

function StatusMenu({
  orderId,
  status,
  needsEmail,
  lang,
  revert,
}: {
  orderId: string;
  status: OrderStatus;
  needsEmail: boolean;
  lang: Locale;
  revert: boolean;
}) {
  const options = revert ? [status, ...REVERT_OPTIONS] : AGENT_SETTABLE_STATUSES;
  const optionLabel = (value: OrderStatus) =>
    revert && value !== status
      ? `${orderStatusLabel(value, lang)} · ${lang === "ar" ? "سحب الوصول" : "retirer l’accès"}`
      : orderStatusLabel(value, lang);
  const [open, setOpen] = useState(false);
  const [askEmail, setAskEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number; width: number } | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuBox({
        top: rect.bottom + 4,
        left: rect.left,
        width: Math.max(rect.width, revert ? 256 : 176),
      });
    }
    setOpen(true);
  }

  function choose(next: OrderStatus) {
    setOpen(false);
    setError(null);
    if (next === status) {
      setAskEmail(false);
      return;
    }
    if (revert) {
      const question =
        lang === "ar"
          ? `تغيير الحالة إلى «${orderStatusLabel(next, lang)}» وسحب الوصول إلى الدورة؟`
          : `Passer en « ${orderStatusLabel(next, lang)} » et retirer l’accès au cours ?`;
      if (!window.confirm(question)) return;
      startTransition(async () => {
        const result = await revertOrderAccess(orderId, next);
        if (result && !result.ok) setError(result.message);
      });
      return;
    }
    if (next === "PAID" && needsEmail) {
      setAskEmail(true);
      return;
    }
    setAskEmail(false);
    startTransition(async () => {
      const result = await updateOrderPipeline(orderId, next);
      if (result && !result.ok) setError(result.message);
    });
  }

  return (
    <div ref={rootRef} className="relative min-w-[9.5rem]">
      <button
        ref={buttonRef}
        type="button"
        disabled={pending}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={toggle}
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-full border px-3 font-body text-sm font-medium transition-colors disabled:opacity-60 ${orderStatusClass(status)}`}
      >
        <span>{pending ? <BusyLabel>{orderStatusLabel(status, lang)}</BusyLabel> : orderStatusLabel(status, lang)}</span>
        <ArrowDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
      </button>
      {open && menuBox
        ? createPortal(
            <ul
              ref={menuRef}
              role="listbox"
              className="fixed z-[80] overflow-hidden rounded-2xl border border-ink-line bg-ink-card py-1 shadow-xl"
              style={{ top: menuBox.top, left: menuBox.left, width: menuBox.width }}
            >
              {options.map((value) => (
                <li key={value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === status}
                    onClick={() => choose(value)}
                    className="flex w-full items-center px-2 py-1.5 text-start"
                  >
                    <span
                      className={`inline-flex min-h-8 w-full items-center rounded-full border px-3 font-body text-xs font-medium ${orderStatusClass(value)} ${value === status ? "ring-1 ring-cream/30" : ""}`}
                    >
                      {optionLabel(value)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
      {askEmail ? (
        <form
          className="mt-2 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setError(null);
            startTransition(async () => {
              const result = await updateOrderPipeline(orderId, "PAID", data);
              if (result && !result.ok) setError(result.message);
              else setAskEmail(false);
            });
          }}
        >
          <input
            name="email"
            type="email"
            required
            autoFocus
            placeholder="email@…"
            className={inputClass}
            dir="ltr"
          />
          <button
            type="submit"
            disabled={pending}
            className={`inline-flex min-h-11 w-full items-center justify-center rounded-full border px-3 font-body text-sm font-medium ${orderStatusClass("PAID")}`}
          >
            {pending ? <BusyLabel>Payé…</BusyLabel> : "Confirmer payé"}
          </button>
        </form>
      ) : null}
      {error ? <p className="mt-1 font-body text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}
