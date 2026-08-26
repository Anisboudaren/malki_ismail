export type AppRole = "ADMIN" | "TEACHER" | "STUDENT" | "CONFIRMATRICE";

export function dashboardHome(role: AppRole) {
  if (role === "ADMIN") return "/admin";
  if (role === "TEACHER") return "/teacher";
  if (role === "CONFIRMATRICE") return "/confirm";
  return "/student";
}
