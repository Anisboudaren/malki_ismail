import { isLocale } from "@/lib/i18n";

export type AppRole = "ADMIN" | "TEACHER" | "STUDENT" | "CONFIRMATRICE";

export function dashboardHome(role: AppRole) {
  if (role === "ADMIN") return "/admin";
  if (role === "TEACHER") return "/teacher";
  if (role === "CONFIRMATRICE") return "/confirm";
  return "/student";
}

/** Same-site return path the role may open after login, or null. */
export function safeNext(next: unknown, role: AppRole): string | null {
  if (typeof next !== "string") return null;
  const path = next.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  if (path === "/login" || path.startsWith("/login/") || path.startsWith("/login?")) return null;
  const home = dashboardHome(role);
  if (path === home || path.startsWith(`${home}/`) || path.startsWith(`${home}?`)) return path;
  const first = path.split(/[/?#]/)[1] ?? "";
  return isLocale(first) ? path : null;
}

export function afterLoginPath(next: unknown, role: AppRole) {
  return safeNext(next, role) ?? dashboardHome(role);
}
