import { NextResponse, type NextRequest } from "next/server";

import { afterLoginPath, dashboardHome, type AppRole } from "@/lib/dashboard-home";
import { getEdgeSession } from "@/lib/auth-edge";
import { AUTH_HINT_COOKIE, AUTH_HINT_MAX_AGE } from "@/lib/auth-hint";

const ROLE_PREFIX: Record<string, AppRole> = {
  admin: "ADMIN",
  teacher: "TEACHER",
  student: "STUDENT",
  confirm: "CONFIRMATRICE",
};

export async function middleware(req: NextRequest) {
  const res = await route(req);
  // Keep the readable "has a login" marker in sync (for people logged in before it existed).
  const session = await sessionOnce(req);
  const hinted = req.cookies.get(AUTH_HINT_COOKIE)?.value === "1";
  if (session && !session.suspended && !hinted) {
    res.cookies.set(AUTH_HINT_COOKIE, "1", { path: "/", sameSite: "lax", maxAge: AUTH_HINT_MAX_AGE });
  } else if ((!session || session.suspended) && hinted) {
    res.cookies.set(AUTH_HINT_COOKIE, "", { path: "/", maxAge: 0 });
  }
  return res;
}

const sessions = new WeakMap<NextRequest, ReturnType<typeof getEdgeSession>>();
function sessionOnce(req: NextRequest) {
  let p = sessions.get(req);
  if (!p) {
    p = getEdgeSession(req.headers.get("cookie"));
    sessions.set(req, p);
  }
  return p;
}

async function route(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await sessionOnce(req);
  const first = pathname.split("/")[1];
  const needed = ROLE_PREFIX[first ?? ""];

  if (pathname === "/inscription" || pathname.endsWith("/inscription")) {
    if (session && !session.suspended) {
      return NextResponse.redirect(new URL(dashboardHome(session.role), req.url));
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    if (session && !session.suspended) {
      const next = afterLoginPath(req.nextUrl.searchParams.get("next"), session.role);
      return NextResponse.redirect(new URL(next, req.url));
    }
    return NextResponse.next();
  }

  if (!needed) return NextResponse.next();

  if (!session || session.suspended) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (session.role !== needed) {
    return NextResponse.redirect(new URL(dashboardHome(session.role), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/login/:path*",
    "/inscription",
    "/:locale/inscription",
    "/admin",
    "/admin/:path*",
    "/teacher",
    "/teacher/:path*",
    "/student",
    "/student/:path*",
    "/confirm",
    "/confirm/:path*",
  ],
};
