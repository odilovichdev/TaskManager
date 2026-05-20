# TaskFlow — Task Manager

## Project Overview
Full-stack task manager for large organizations with dynamic RBAC, real-time collaboration, and full project hierarchy (Project → Task → Subtask).

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Backend | NestJS 11, TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Real-time | Socket.io 4 |
| Auth | JWT (access 15min + refresh 7day, httpOnly cookie) |
| Frontend | React 19, TypeScript |
| UI | MUI 7 (Material UI) |
| State | Zustand 5 |
| Data Fetching | TanStack React Query 5 |
| Build Tool | Vite 6 |
| Containerization | Docker + Docker Compose |

## Project Structure
```
task_manager/
├── src/                    # NestJS backend
│   ├── auth/               # JWT authentication
│   ├── user/               # User management
│   ├── role/               # Dynamic RBAC
│   ├── organization/       # Multi-tenant organizations
│   ├── project/            # Projects
│   ├── task/               # Tasks
│   ├── subtask/            # Subtasks
│   ├── label/              # Custom labels
│   ├── comment/            # Task comments
│   ├── attachment/         # File attachments
│   ├── notification/       # Notifications
│   ├── activity-log/       # Audit log
│   ├── gateway/            # WebSocket Gateway
│   ├── common/             # Guards, decorators
│   ├── prisma/             # PrismaService
│   └── config/             # App configuration
├── frontend/               # React 19 frontend
│   └── src/
│       ├── api/            # Axios + React Query hooks
│       ├── components/     # Shared components
│       │   └── layout/     # AppLayout, Sidebar, Header
│       ├── pages/          # Route pages
│       ├── stores/         # Zustand stores
│       ├── hooks/          # Custom hooks
│       ├── types/          # TypeScript types
│       ├── socket/         # Socket.io client
│       └── theme/          # MUI theme
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Seed data
├── nginx/
│   └── nginx.conf          # Nginx reverse proxy config
├── uploads/                # Local file storage (gitignored)
├── docker-compose.yml      # Production Docker setup
├── docker-compose.dev.yml  # Development Docker setup
├── Dockerfile              # Production backend image
└── Dockerfile.dev          # Development backend image
```

## Development Setup

### Prerequisites
- Docker Desktop installed

### Birinchi marta (First-time setup) — 1 buyruq
```bash
# .env faylini nusxa oling
cp .env.example .env

# Hammasi bitta buyruqda: build + start + migrate + seed
make setup

# Tayyor!
# Frontend : http://localhost:5173
# Backend  : http://localhost:3000/api
# Login    : admin@taskflow.com / Admin@123
```

### Kundalik ishlatish (Daily use)
```bash
make build      # Faqat imagelarni build qilish
make up         # Faqat ishga tushirish (build qilmaydi)
make up-d       # Background da ishga tushirish
make dev        # Build + ishga tushirish (foreground)
make dev-d      # Build + background
make down       # To'xtatish
make restart    # Restart
```

### Logs va debug
```bash
make logs       # Barcha loglar
make logs-b     # Faqat backend
make logs-f     # Faqat frontend
make shell-b    # Backend container ichiga kirish
make shell-f    # Frontend container ichiga kirish
```

### Database
```bash
make migrate    # Schema o'zgarishlarini DB ga push qilish
make seed       # Default ma'lumotlarni yuklash
make studio     # Prisma Studio (http://localhost:5555)
```

### Without Docker (local)
```bash
# Backend
npm install
cp .env.example .env  # edit DATABASE_URL to use localhost:5432
npm run prisma:push
npm run prisma:seed
npm run start:dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Environment Variables
See `.env.example` for all required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — JWT signing key (change in production!)
- `JWT_REFRESH_SECRET` — Refresh token signing key
- `JWT_EXPIRES_IN` — Access token expiry (default: 15m)
- `JWT_REFRESH_EXPIRES_IN` — Refresh token expiry (default: 7d)
- `FRONTEND_URL` — Frontend URL for CORS
- `PORT` — Backend port (default: 3000)
- `UPLOAD_DEST` — File upload directory (default: ./uploads)

## Architecture Decisions

### Dynamic RBAC
Roles have `permissions: String[]` (e.g., ["task:create", "project:read"]). Guards check:
```typescript
@Permissions('task:create')
async createTask() {}
```

### WebSocket Rooms
- `project:{id}` — all members of a project
- `org:{id}` — all members of an organization
- `user:{id}` — individual user for private notifications

### JWT Flow
1. Login → gets accessToken (15min) + refreshToken set as httpOnly cookie
2. Each request → Authorization: Bearer {accessToken}
3. 401 response → frontend auto-refreshes via /auth/refresh (cookie)
4. Logout → clears cookie + DB refreshToken

### File Upload
Files stored at `./uploads/{timestamp}-{random}.{ext}`, served at `/uploads/*`.

## API Conventions
- Global prefix: `/api`
- Auth: `Authorization: Bearer {token}`
- Pagination: `?page=1&limit=20`
- Errors: `{ statusCode, message, error }`

## Database Schema Key Points
- All IDs use cuid()
- Soft relationships: Task.assigneeId is nullable (onDelete: SetNull)
- Hard cascade: Task deleted → Subtasks, Comments, Attachments deleted
- Organization isolation: All queries filter by organizationId
- Role permissions: String[] for flexible RBAC

## Permission Reference
```
project:create, project:read, project:update, project:delete
task:create, task:read, task:update, task:delete, task:assign
subtask:create, subtask:update, subtask:delete
user:create, user:read, user:update, user:delete
role:create, role:read, role:update, role:delete
label:create, label:update, label:delete
comment:create, comment:delete
attachment:upload, attachment:delete
```

## Default Login (after seed)
- Email: admin@taskflow.com
- Password: Admin@123

## Code Style
- TypeScript (noImplicitAny: false)
- Double quotes
- Semicolons
- 2-space indent
- NestJS: named exports for services/controllers/modules
- React: default exports for pages/components
