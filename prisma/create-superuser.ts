import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

/**
 * Creates (or upgrades) a superuser with full Admin permissions.
 *
 * Usage:
 *   EMAIL="admin@example.com" PASS="strongPassword" \
 *     npx ts-node prisma/create-superuser.ts
 *
 * Behavior:
 *   - Reads EMAIL and PASS from environment variables.
 *   - Picks the first organization in the database; creates a default one if none exists.
 *   - Ensures an "Admin" role with ALL permissions exists in that organization.
 *   - If the user already exists: updates password, activates account, assigns Admin role.
 *   - Otherwise: creates a new active Admin user.
 */

const prisma = new PrismaClient();

const ALL_PERMISSIONS = [
  "project:create", "project:read", "project:update", "project:delete",
  "task:create", "task:read", "task:update", "task:delete", "task:assign",
  "subtask:create", "subtask:update", "subtask:delete",
  "user:create", "user:read", "user:update", "user:delete",
  "role:create", "role:read", "role:update", "role:delete",
  "label:create", "label:update", "label:delete",
  "comment:create", "comment:update", "comment:delete",
  "attachment:upload", "attachment:delete",
];

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

async function main() {
  const email = process.env.EMAIL?.trim().toLowerCase();
  const password = process.env.PASS;

  if (!email || !password) {
    console.error("ERROR: EMAIL and PASS environment variables are required.");
    console.error('Example: EMAIL="admin@example.com" PASS="strong123" npx ts-node prisma/create-superuser.ts');
    process.exit(1);
  }

  if (!isValidEmail(email)) {
    console.error(`ERROR: "${email}" is not a valid email address.`);
    process.exit(1);
  }

  if (password.length < 6) {
    console.error("ERROR: Password must be at least 6 characters.");
    process.exit(1);
  }

  // 1. Pick or create an organization.
  let organization = await prisma.organization.findFirst({
    orderBy: { createdAt: "asc" },
  });

  if (!organization) {
    organization = await prisma.organization.create({
      data: { name: "TaskFlow Demo", slug: "taskflow-demo" },
    });
    console.log(`Created organization: ${organization.name} (${organization.id})`);
  } else {
    console.log(`Using existing organization: ${organization.name} (${organization.id})`);
  }

  // 2. Ensure Admin role exists with full permissions.
  const adminRole = await prisma.role.upsert({
    where: {
      organizationId_name: { organizationId: organization.id, name: "Admin" },
    },
    update: { permissions: ALL_PERMISSIONS },
    create: {
      name: "Admin",
      description: "Full access to all features",
      permissions: ALL_PERMISSIONS,
      isDefault: true,
      organizationId: organization.id,
    },
  });

  // 3. Hash password and upsert user.
  const hashedPassword = await bcrypt.hash(password, 10);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const updated = await prisma.user.update({
      where: { email },
      data: {
        password: hashedPassword,
        roleId: adminRole.id,
        isActive: true,
        organizationId: organization.id,
      },
    });
    console.log(`Updated existing user → superuser: ${updated.email}`);
  } else {
    const created = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        fullName: email.split("@")[0],
        roleId: adminRole.id,
        organizationId: organization.id,
        isActive: true,
      },
    });
    console.log(`Created superuser: ${created.email} (${created.id})`);
  }

  console.log("");
  console.log("=======================================");
  console.log("  Superuser ready");
  console.log(`  Email    : ${email}`);
  console.log(`  Org      : ${organization.name}`);
  console.log(`  Role     : Admin (full permissions)`);
  console.log("=======================================");
}

main()
  .catch((e) => {
    console.error("create-superuser failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
