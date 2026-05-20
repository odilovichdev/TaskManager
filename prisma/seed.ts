import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

// ─── All available permissions ────────────────────────────────────────────────
const ALL_PERMISSIONS = [
  "project:create",
  "project:read",
  "project:update",
  "project:delete",
  "task:create",
  "task:read",
  "task:update",
  "task:delete",
  "task:assign",
  "subtask:create",
  "subtask:update",
  "subtask:delete",
  "user:create",
  "user:read",
  "user:update",
  "user:delete",
  "role:create",
  "role:read",
  "role:update",
  "role:delete",
  "label:create",
  "label:update",
  "label:delete",
  "comment:create",
  "comment:update",
  "comment:delete",
  "attachment:upload",
  "attachment:delete",
];

const MANAGER_PERMISSIONS = [
  "project:create",
  "project:read",
  "project:update",
  "task:create",
  "task:read",
  "task:update",
  "task:delete",
  "task:assign",
  "subtask:create",
  "subtask:update",
  "subtask:delete",
  "comment:create",
  "comment:update",
  "comment:delete",
  "attachment:upload",
  "attachment:delete",
  "label:create",
  "label:update",
  "user:read",
];

const MEMBER_PERMISSIONS = [
  "project:read",
  "task:create",
  "task:read",
  "task:update",
  "subtask:create",
  "subtask:update",
  "comment:create",
  "comment:update",
  "attachment:upload",
  "label:read",
  "user:read",
];

async function main() {
  console.log("Seeding database...");

  // ── 1. Organization ──────────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: "taskflow-demo" },
    update: {},
    create: {
      name: "TaskFlow Demo",
      slug: "taskflow-demo",
    },
  });

  console.log(`Organization: ${org.name} (${org.id})`);

  // ── 2. Roles ─────────────────────────────────────────────────────────────────
  const adminRole = await prisma.role.upsert({
    where: { organizationId_name: { organizationId: org.id, name: "Admin" } },
    update: { permissions: ALL_PERMISSIONS },
    create: {
      name: "Admin",
      description: "Full access to all features",
      permissions: ALL_PERMISSIONS,
      isDefault: true,
      organizationId: org.id,
    },
  });

  const managerRole = await prisma.role.upsert({
    where: {
      organizationId_name: { organizationId: org.id, name: "Manager" },
    },
    update: { permissions: MANAGER_PERMISSIONS },
    create: {
      name: "Manager",
      description: "Can manage projects, tasks and team members",
      permissions: MANAGER_PERMISSIONS,
      isDefault: false,
      organizationId: org.id,
    },
  });

  const memberRole = await prisma.role.upsert({
    where: { organizationId_name: { organizationId: org.id, name: "Member" } },
    update: { permissions: MEMBER_PERMISSIONS },
    create: {
      name: "Member",
      description: "Standard contributor access",
      permissions: MEMBER_PERMISSIONS,
      isDefault: false,
      organizationId: org.id,
    },
  });

  console.log(
    `Roles: ${adminRole.name}, ${managerRole.name}, ${memberRole.name}`,
  );

  // ── 3. Admin user ─────────────────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash("Admin@123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@taskflow.com" },
    update: {},
    create: {
      email: "admin@taskflow.com",
      password: hashedPassword,
      fullName: "Super Admin",
      roleId: adminRole.id,
      organizationId: org.id,
    },
  });

  console.log(`Admin user: ${adminUser.email} (${adminUser.id})`);

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
