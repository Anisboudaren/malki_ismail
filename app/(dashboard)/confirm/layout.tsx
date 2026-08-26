import { Role } from "@prisma/client";

import { requireRole } from "@/lib/require-user";

export default async function ConfirmGate({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(Role.CONFIRMATRICE);
  return children;
}
