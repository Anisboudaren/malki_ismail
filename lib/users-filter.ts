import { Prisma, Role } from "@prisma/client";

export const USER_ROLES: Role[] = ["ADMIN", "TEACHER", "STUDENT", "CONFIRMATRICE"];

export type UserStatusFilter = "all" | "active" | "suspended";

const Q_MAX = 80;

export function parseUserSearch(q?: string) {
  return (q ?? "").trim().slice(0, Q_MAX);
}

export function parseUserRole(role?: string): Role | undefined {
  return USER_ROLES.includes(role as Role) ? (role as Role) : undefined;
}

export function parseUserStatus(status?: string): UserStatusFilter {
  if (status === "active" || status === "suspended") return status;
  return "all";
}

export function usersListWhere(
  q: string,
  role: Role | undefined,
  status: UserStatusFilter,
): Prisma.UserWhereInput {
  const parts: Prisma.UserWhereInput[] = [];
  if (role) parts.push({ role });
  if (status === "active") parts.push({ suspended: false });
  if (status === "suspended") parts.push({ suspended: true });
  if (q) {
    parts.push({
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { whatsapp: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (parts.length === 0) return {};
  if (parts.length === 1) return parts[0]!;
  return { AND: parts };
}

export function usersListHref(q: string, role?: Role, status: UserStatusFilter = "all") {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (status !== "all") params.set("status", status);
  const s = params.toString();
  return s ? `/admin/users?${s}` : "/admin/users";
}

export function usersListExtra(q: string, role?: Role, status: UserStatusFilter = "all") {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (status !== "all") params.set("status", status);
  const s = params.toString();
  return s ? `&${s}` : "";
}
