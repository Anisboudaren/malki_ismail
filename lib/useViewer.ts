"use client";

import { useEffect, useState } from "react";

import type { NavAccount } from "@/app/components/Nav";
import { AUTH_HINT_COOKIE } from "@/lib/auth-hint";

export type Viewer = {
  account: NavAccount | null;
  course: { enrolled: boolean; pending: boolean; whatsapp: string } | null;
};

const cache = new Map<string, Promise<Viewer>>();
const ANON: Viewer = { account: null, course: null };

function hasLoginHint() {
  return document.cookie.split(";").some((c) => c.trim().startsWith(`${AUTH_HINT_COOKIE}=1`));
}

/** null while loading; anonymous visitors resolve instantly without a request. */
export function useViewer(courseId?: string | null): Viewer | null {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  useEffect(() => {
    if (!hasLoginHint()) {
      setViewer(ANON);
      return;
    }
    const key = courseId ?? "";
    let p = cache.get(key);
    if (!p) {
      p = fetch(`/api/viewer${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ""}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? (r.json() as Promise<Viewer>) : ANON))
        .catch(() => ANON);
      cache.set(key, p);
    }
    let alive = true;
    void p.then((v) => alive && setViewer(v));
    return () => {
      alive = false;
    };
  }, [courseId]);
  return viewer;
}
