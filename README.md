# TaskFlow

A full-stack task management platform for organizations, featuring real-time collaboration, dynamic role-based access control (RBAC), and a hierarchical project structure.

## Overview

TaskFlow is built around a **Project → Task → Subtask** hierarchy and supports multiple organizations from a single deployment. Every project is isolated by `organizationId`, and access is controlled by a flexible permissions system where each role carries an arbitrary list of permission strings (e.g. `task:create`, `project:delete`).

The frontend is a React 19 single-page application that talks to a NestJS 11 REST API and a Socket.IO gateway. PostgreSQL stores all persistent state via Prisma; uploaded files live on the host filesystem and are served as static assets.

## Features

- **Dynamic RBAC** — roles are records in the database with arbitrary permission arrays, not hard-coded enums.
- **Multi-tenancy** — organization-scoped data isolation enforced at the service layer.
- **Real-time updates** — task creation, status changes, comments, and notifications stream over Socket.IO.
- **Browser notifications** — desktop popups + audio cue when a notification arrives, regardless of which page the user is on.
- **Kanban board** — drag-and-drop task status changes with optimistic local updates and rollback on error.
- **Subtasks, comments, attachments, activity log** — all available per task with author/uploader tracking.
- **File uploads with MIME allowlist** — image, document, and archive types only; size-limited.
- **JWT auth with refresh rotation** — short-lived access token (15 min) + httpOnly refresh cookie (7 days), with rotation on each refresh.
- **Internationalization** — English, Russian, and Uzbek (Latin) UI translations. `dayjs` locales are kept in sync with the active language.
- **Light & dark themes** — MUI theme tokens, persisted in `localStorage`.

## Tech Stack

| Layer            | Technology                                     |
| ---------------- | ---------------------------------------------- |
| Backend          | NestJS 11, TypeScript                          |
| ORM              | Prisma 6                                       |
| Database         | PostgreSQL 16                                  |
| Real-time        | Socket.IO 4 (namespace `/ws`)                  |
| Auth             | JWT (access 15 min + httpOnly refresh 7 days)  |
| Frontend         | React 19, TypeScript                           |
| UI               | Material UI 7                                  |
| State            | Zustand 5                                      |
| Data fetching    | TanStack React Query 5                         |
| Forms            | React Hook Form + Zod                          |
| Drag & drop      | dnd-kit                                        |
| Build tool       | Vite 6                                         |
| Containerization | Docker + Docker Compose                        |
| i18n             | i18next + react-i18next                        |

## Architecture

### Directory Layout

```
task_manager/
├── src/                    # NestJS backend
│   ├── auth/               # JWT login, refresh, logout
│   ├── user/               # User CRUD, avatar upload
│   ├── role/               # Roles + permission arrays
│   ├── organization/       # Multi-tenant organizations
│   ├── project/            # Projects (org-scoped)
│   ├── task/               # Tasks, status, assignment
│   ├── subtask/            # Subtasks
│   ├── label/              # Custom colored labels
│   ├── comment/            # Task comments + notifications
│   ├── attachment/         # File uploads (MIME allowlist)
│   ├── notification/       # In-app notifications
│   ├── activity-log/       # Audit log
│   ├── gateway/            # Socket.IO gateway, room mgmt
│   ├── common/             # Guards, decorators, base service
│   ├── prisma/             # PrismaService
│   └── config/
├── frontend/               # React 19 SPA
│   └── src/
│       ├── api/            # axios + React Query hooks
│       ├── components/     # Shared UI (layout, common)
│       ├── pages/          # Routed pages
│       ├── stores/         # Zustand stores (auth, theme)
│       ├── hooks/          # Custom hooks
│       ├── socket/         # Socket.IO client wrapper
│       ├── types/          # Shared TypeScript types
│       ├── theme/          # MUI theme factory
│       └── i18n/           # Locales + i18next config
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Default admin + roles
├── nginx/                  # Reverse proxy config
├── uploads/                # Local file storage (gitignored)
├── docker-compose.yml      # Production compose
├── docker-compose.dev.yml  # Development compose
├── Dockerfile              # Backend production image
├── Dockerfile.dev          # Backend development image
└── Makefile                # Common commands
```

### Permission Model

Roles store a `permissions: String[]` array. Controllers declare required permissions with the `@Permissions()` decorator; the `PermissionsGuard` reads the JWT-authenticated user's role and rejects requests that lack any required permission.

```typescript
@Permissions("task:create")
async createTask() { /* ... */ }
```

### Multi-tenant Isolation

Every service method that reads or writes tenant data accepts `organizationId` (resolved from `@CurrentUser`) and includes it in the Prisma `where` clause — directly or via nested relations such as `project: { organizationId }`. Cross-organization access returns `404 Not Found` to avoid leaking IDs.

### Real-time Rooms

The gateway joins each socket to:

- `user:{userId}` — private notifications.
- `org:{organizationId}` — organization-wide events.
- `project:{projectId}` — joined explicitly on `join:project`, gated by membership check.

Server-side helpers `emitToUser`, `emitToOrg`, and `emitToProject` route events to the correct room.

### JWT Lifecycle

1. **Login** — server returns `accessToken` (15 min) and sets `refresh_token` httpOnly cookie (7 days).
2. **Each request** — client sends `Authorization: Bearer <accessToken>`.
3. **401 from API** — axios interceptor calls `/auth/refresh` (uses cookie). Concurrent failures queue up and replay with the new token.
4. **Refresh** — refresh token is rotated; the old hash is invalidated in the database.
5. **Logout** — refresh hash cleared, cookie removed, socket disconnected.

## Quick Start

### Prerequisites

- Docker Desktop (Windows / macOS) or Docker Engine + Docker Compose (Linux).

### One-shot Bootstrap

```bash
cp .env.example .env
make setup           # build + start + migrate + seed
```

That runs the build, starts every container, applies the Prisma schema, and seeds a default admin and a baseline role set.

| Service  | URL                              |
| -------- | -------------------------------- |
| Frontend | http://localhost:5173            |
| Backend  | http://localhost:3000/api        |
| Prisma Studio | http://localhost:5555 (run `make studio`) |

Default credentials after seeding:

- **Email:** `admin@taskflow.com`
- **Password:** `Admin@123`

### Daily Commands

```bash
make build       # rebuild images
make up          # start (no rebuild)
make up-d        # start in background
make dev         # build + start (foreground)
make dev-d       # build + start (background)
make down        # stop everything
make restart     # restart containers
```

### Logs & Debugging

```bash
make logs        # follow all logs
make logs-b      # backend only
make logs-f      # frontend only
make shell-b     # exec into backend container
make shell-f     # exec into frontend container
```

### Database

```bash
make migrate     # prisma db push
make seed        # run seed script
make studio      # open Prisma Studio
```

### Create Superuser

Promote a new or existing user to Admin (full permissions) at any time:

```bash
make create-superuser EMAIL="admin@example.com" PASS="strongPass123"
```

If the email already exists, the password is reset and the user is reassigned to the Admin role. Otherwise a new active user is created. The first organization in the database is used; one is created automatically if none exists.

## Manual Setup (without Docker)

```bash
# Backend
npm install
cp .env.example .env       # edit DATABASE_URL → localhost:5432
npm run prisma:push
npm run prisma:seed
npm run start:dev

# Frontend (in a separate terminal)
cd frontend
npm install
npm run dev
```

## Environment Variables

See [.env.example](.env.example) for the full list.

| Variable                   | Default                                            | Notes                                                                        |
| -------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`             | postgresql://postgres:password@postgres:5432/...   | Postgres connection string                                                   |
| `JWT_SECRET`               | _required, ≥ 32 chars_                             | App refuses to start if missing or too short                                 |
| `JWT_REFRESH_SECRET`       | _required_                                         | Separate secret for refresh tokens                                           |
| `JWT_EXPIRES_IN`           | `15m`                                              | Access token lifetime                                                        |
| `JWT_REFRESH_EXPIRES_IN`   | `7d`                                               | Refresh token lifetime                                                       |
| `FRONTEND_URL`             | `http://localhost:5173`                            | Used for CORS                                                                |
| `PORT`                     | `3000`                                             | Backend port                                                                 |
| `UPLOAD_DEST`              | `./uploads`                                        | Local file storage path                                                      |
| `MAX_FILE_SIZE`            | `10485760` (10 MB)                                 | Per-file upload limit                                                        |
| `COOKIE_SECRET`            | _change in production_                             | Cookie signing secret                                                        |
| `NODE_ENV`                 | `development`                                      | Set to `production` to enable secure cookies                                 |
| `VITE_API_URL` (frontend)  | `http://localhost:3000/api`                        | Backend base URL the SPA talks to                                            |

## API Conventions

- **Global prefix:** `/api`
- **Auth:** `Authorization: Bearer <accessToken>` on every request
- **Refresh:** uses the `refresh_token` httpOnly cookie; client never reads it
- **Pagination:** `?page=1&limit=20`
- **Error shape:** `{ statusCode, message, error }`

## Permission Reference

```
project:create, project:read, project:update, project:delete
task:create,    task:read,    task:update,    task:delete, task:assign
subtask:create, subtask:update, subtask:delete
user:create,    user:read,    user:update,    user:delete
role:create,    role:read,    role:update,    role:delete
label:create,   label:update, label:delete
comment:create, comment:update, comment:delete
attachment:upload, attachment:delete
```

## Database Schema Notes

- All primary keys are CUIDs (`@default(cuid())`).
- `Task.assigneeId` is nullable — if the user is deleted, the task remains (`onDelete: SetNull`).
- Deleting a task cascades to its subtasks, comments, and attachments.
- Deleting a project cascades to all of its tasks (and downward).
- Notifications carry `metadata: Json?` for client-side i18n rendering.
- Refresh tokens are stored as bcrypt hashes, not plaintext.

## Code Style

- TypeScript strict everywhere except `noImplicitAny: false` on the frontend (legacy).
- Double quotes, semicolons, 2-space indent.
- Backend: named exports for services / controllers / modules.
- Frontend: default export per page or page-component, named exports for shared utilities.
- All user-facing strings flow through `i18next`. The `dayjs` locale is synced to the active i18n language.

## Security Notes

- File uploads are filtered against a MIME and extension allowlist, then stored with a randomized filename. The UI further routes images through a lightbox; non-image files download with original names.
- WebSocket joins (`join:project`) verify project membership before granting access to the room.
- A user cannot change their own `roleId` — even with `user:update`. Privilege escalation requires another administrator.
- The 403 response triggers a localized "no permission" toast on the frontend; network failures show a localized "no connection" toast.

## License

Internal project — not for redistribution.
