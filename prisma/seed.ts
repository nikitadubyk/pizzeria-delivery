import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../app/generated/prisma/client";
import { hashPassword } from "../lib/auth/crypto";

function requireEnv(
  name: "DATABASE_URL" | "SUPER_ADMIN_EMAIL" | "SUPER_ADMIN_PASSWORD"
) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} must be set to seed the super administrator`);
  }

  return value;
}

const databaseUrl = requireEnv("DATABASE_URL");
const email = requireEnv("SUPER_ADMIN_EMAIL").toLowerCase();
const password = requireEnv("SUPER_ADMIN_PASSWORD");
const name = process.env.SUPER_ADMIN_NAME?.trim() || "Super Admin";

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await hashPassword(password);
  const existingSuperAdmin = await prisma.user.findFirst({
    where: {
      role: "SUPER_ADMIN",
      restaurantId: null,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  const superAdmin = existingSuperAdmin
    ? await prisma.user.update({
        where: { id: existingSuperAdmin.id },
        data: {
          email,
          name,
          password: passwordHash,
          phone: null,
          isActive: true,
        },
      })
    : await prisma.user.create({
        data: {
          email,
          name,
          password: passwordHash,
          role: "SUPER_ADMIN",
          restaurantId: null,
          phone: null,
        },
      });

  console.info(`Super administrator ${superAdmin.email} is ready`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
