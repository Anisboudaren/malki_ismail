/**
 * Import completed WooCommerce orders from the CSV export.
 * Creates/updates STUDENT accounts and grants the live photography course.
 *
 * Usage:
 *   npx dotenv -e .env.local -- node scripts/import-completed-orders.mjs --dry-run
 *   npx dotenv -e .env.local -- node scripts/import-completed-orders.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient, OrderSource, OrderStatus, Role } from "@prisma/client";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = join(root, "order-export-2026-08-19-01-20-08.csv");
const dryRun = process.argv.includes("--dry-run");
const COURSE_SLUG = "makeup-mode-smartphone";

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let i = 0;
  let inQuotes = false;
  const s = text.replace(/^\uFEFF/, "");
  while (i < s.length) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      cell += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ",") {
      row.push(cell);
      cell = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
      continue;
    }
    cell += c;
    i++;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function digits(value) {
  return value.replace(/[^\d+]/g, "");
}

function isValidEmail(email) {
  if (!email || !email.includes("@")) return false;
  if (email.endsWith("@students.malkiacademy.local")) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function loadCompletedBuyers() {
  const rows = parseCsv(readFileSync(csvPath, "utf8"));
  const headers = rows[0];
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]));
  const buyers = new Map();

  for (const row of rows.slice(1)) {
    if (!row.some((cell) => cell && cell.trim())) continue;
    const status = (row[idx.status] || "").trim().toLowerCase();
    if (status !== "completed") continue;

    const email = (row[idx.customer_email] || row[idx.billing_email] || "")
      .trim()
      .toLowerCase();
    if (!isValidEmail(email)) continue;

    const name = [row[idx.billing_first_name], row[idx.billing_last_name]]
      .map((part) => (part || "").trim())
      .filter(Boolean)
      .join(" ");
    const phone = digits(row[idx.billing_phone] || "");

    const prev = buyers.get(email);
    if (!prev) {
      buyers.set(email, { email, name, phone, orders: 1 });
    } else {
      prev.orders += 1;
      if (!prev.name && name) prev.name = name;
      if (!prev.phone && phone) prev.phone = phone;
    }
  }

  return [...buyers.values()];
}

async function main() {
  const buyers = loadCompletedBuyers();
  const prisma = new PrismaClient();

  try {
    const course = await prisma.course.findUnique({
      where: { slug: COURSE_SLUG },
      select: { id: true, slug: true, titleFr: true, priceDzd: true },
    });
    if (!course) {
      throw new Error(`Course not found: ${COURSE_SLUG}`);
    }

    const existingUsers = await prisma.user.findMany({
      where: { email: { in: buyers.map((b) => b.email) } },
      select: {
        id: true,
        email: true,
        role: true,
        enrollments: { where: { courseId: course.id }, select: { id: true } },
        orders: {
          where: { courseId: course.id, status: { in: [OrderStatus.PAID, OrderStatus.COMP] } },
          select: { id: true },
        },
      },
    });
    const byEmail = new Map(existingUsers.map((u) => [u.email, u]));

    const stats = {
      dryRun,
      course: course.slug,
      completedBuyers: buyers.length,
      usersCreated: 0,
      usersUpdated: 0,
      alreadyEnrolled: 0,
      enrolled: 0,
      ordersCreated: 0,
      skippedAdmin: 0,
    };

    for (const buyer of buyers) {
      const existing = byEmail.get(buyer.email);
      if (existing?.role === Role.ADMIN || existing?.role === Role.TEACHER) {
        stats.skippedAdmin += 1;
        continue;
      }

      if (dryRun) {
        if (!existing) stats.usersCreated += 1;
        else stats.usersUpdated += 1;
        if (existing?.enrollments.length) stats.alreadyEnrolled += 1;
        else stats.enrolled += 1;
        if (!existing?.orders.length) stats.ordersCreated += 1;
        continue;
      }

      const user = await prisma.user.upsert({
        where: { email: buyer.email },
        create: {
          email: buyer.email,
          name: buyer.name || null,
          whatsapp: buyer.phone || null,
          role: Role.STUDENT,
          emailVerified: new Date(),
        },
        update: {
          name: buyer.name || undefined,
          whatsapp: buyer.phone || undefined,
        },
      });

      if (existing) stats.usersUpdated += 1;
      else stats.usersCreated += 1;

      const enrollment = await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        create: { userId: user.id, courseId: course.id },
        update: {},
      });
      if (existing?.enrollments.length) stats.alreadyEnrolled += 1;
      else stats.enrolled += 1;

      const existingOrder = await prisma.order.findFirst({
        where: {
          userId: user.id,
          courseId: course.id,
          status: { in: [OrderStatus.PAID, OrderStatus.COMP] },
        },
      });
      if (!existingOrder) {
        await prisma.order.create({
          data: {
            name: buyer.name || user.name || user.email,
            whatsapp: buyer.phone || user.whatsapp || "",
            email: user.email,
            courseId: course.id,
            userId: user.id,
            status: OrderStatus.COMP,
            source: OrderSource.MANUAL_GRANT,
            amountDzd: 0,
            confirmedAt: new Date(),
          },
        });
        stats.ordersCreated += 1;
      }

      void enrollment;
    }

    const enrolledNow = await prisma.enrollment.count({ where: { courseId: course.id } });
    stats.courseEnrollments = enrolledNow;
    console.log(JSON.stringify(stats, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
