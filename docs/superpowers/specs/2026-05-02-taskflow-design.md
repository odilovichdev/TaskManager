# TaskFlow — Design Specification
*Date: 2026-05-02*

## Overview
Task manager for large organizations with dynamic RBAC, real-time collaboration, and full project hierarchy.

**Stack:** NestJS 11 + Prisma + PostgreSQL | React 19 + MUI 7 + Zustand + React Query + Socket.io | Docker

---

## 1. Architecture

### Monolith structure (single repo)
```
task_manager/
├── src/                    # NestJS backend
│   ├── auth/               # JWT login, refresh token
│   ├── user/               # User CRUD
│   ├── role/               # Dynamic RBAC (permissions: String[])
│   ├── organization/       # Multi-tenant org
│   ├── project/            # Project CRUD + members
│   ├── task/               # Task CRUD + status
│   ├── subtask/            # Subtask CRUD
│   ├── label/              # Org-scoped custom labels
│   ├── comment/            # Task comments
│   ├── attachment/         # File upload (Multer)
│   ├── notification/       # WebSocket + DB notifications
│   ├── activity-log/       # Audit trail
│   ├── gateway/            # Socket.io WebSocket Gateway
│   ├── common/             # Guards, decorators, interceptors, pipes
│   ├── prisma/             # PrismaService
│   └── config/             # Env config (NestJS ConfigModule)
├── frontend/               # React 19 + MUI 7
│   └── src/
│       ├── api/            # Axios instances + React Query hooks
│       ├── components/     # Shared UI components
│       ├── pages/          # Route pages
│       ├── stores/         # Zustand stores
│       ├── hooks/          # Custom React hooks
│       ├── types/          # TypeScript interfaces
│       ├── socket/         # Socket.io client manager
│       ├── theme/          # MUI theme config
│       └── utils/          # Helpers
├── prisma/
│   └── schema.prisma
├── uploads/                # Local file storage (gitignored)
├── nginx/                  # Nginx config for production
├── docker-compose.yml      # Production
├── docker-compose.dev.yml  # Development (hot reload)
├── Dockerfile
├── Dockerfile.dev
└── CLAUDE.md
```

---

## 2. UI Design System

**Style:** Glassmorphism + Flat Design hybrid

### Color Palette
| Role | Hex |
|------|-----|
| Primary | #0F172A |
| Secondary | #334155 |
| CTA/Accent | #0369A1 |
| Background | #F8FAFC |
| Text | #020617 |
| Surface | rgba(255,255,255,0.8) |
| Success | #16A34A |
| Warning | #D97706 |
| Danger | #DC2626 |
| Muted | #64748B |

### Typography
- Font: Plus Jakarta Sans (300, 400, 500, 600, 700)
- H1: 32px/700, H2: 24px/600, H3: 20px/600
- Body: 16px/400/1.5, Label: 14px/500, Caption: 12px/400

### Components
- Input height: 48px, Button MD: 40px, LG: 48px
- Card: 24px padding, 12px radius
- Sidebar: 240px expanded / 64px collapsed
- Header: 64px, Spacing base: 8px grid, Transitions: 150-200ms

### Status Colors
| Status | Color |
|--------|-------|
| BACKLOG | #94A3B8 |
| TODO | #3B82F6 |
| IN_PROGRESS | #F59E0B |
| REVIEW | #8B5CF6 |
| DONE | #10B981 |
| CANCELLED | #EF4444 |

### Priority Colors
| Priority | Color |
|----------|-------|
| LOW | #94A3B8 |
| MEDIUM | #3B82F6 |
| HIGH | #F59E0B |
| URGENT | #EF4444 |

---

## 3. Database Schema

### Key Models
- **User** — email, password, fullName, avatar, roleId, organizationId
- **Role** — name, permissions: String[], isDefault, organizationId
- **Organization** — name, slug, logo
- **Project** — name, description, color, status, organizationId
- **ProjectMember** — projectId, userId (many-to-many)
- **Task** — title, description, status, priority, deadline, order, projectId, assigneeId, creatorId
- **Subtask** — title, status, priority, deadline, taskId, assigneeId
- **Label** — name, color, organizationId
- **TaskLabel** — taskId, labelId (many-to-many)
- **Comment** — content, taskId, authorId
- **Attachment** — filename, url, size, taskId, uploadedById
- **Notification** — type, message, isRead, link, userId
- **ActivityLog** — action, oldValue, newValue, entityType, entityId, userId, taskId

### Enums
- **TaskStatus:** BACKLOG | TODO | IN_PROGRESS | REVIEW | DONE | CANCELLED
- **Priority:** LOW | MEDIUM | HIGH | URGENT
- **ProjectStatus:** ACTIVE | ARCHIVED | COMPLETED
- **NotificationType:** TASK_ASSIGNED | TASK_UPDATED | TASK_COMMENTED | SUBTASK_ASSIGNED | DEADLINE_REMINDER

---

## 4. API Endpoints

### Auth
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout
- GET  /auth/me

### Users
- GET    /users
- GET    /users/:id
- POST   /users
- PATCH  /users/:id
- DELETE /users/:id
- PATCH  /users/:id/avatar

### Roles
- GET    /roles
- POST   /roles
- PATCH  /roles/:id
- DELETE /roles/:id

### Organizations
- GET   /organizations/me
- PATCH /organizations/me

### Projects
- GET    /projects
- POST   /projects
- GET    /projects/:id
- PATCH  /projects/:id
- DELETE /projects/:id
- POST   /projects/:id/members
- DELETE /projects/:id/members/:userId

### Tasks
- GET    /projects/:projectId/tasks
- POST   /projects/:projectId/tasks
- GET    /tasks/:id
- PATCH  /tasks/:id
- DELETE /tasks/:id
- PATCH  /tasks/:id/status
- PATCH  /tasks/:id/assign

### Subtasks
- GET    /tasks/:taskId/subtasks
- POST   /tasks/:taskId/subtasks
- PATCH  /subtasks/:id
- DELETE /subtasks/:id

### Labels
- GET    /labels
- POST   /labels
- PATCH  /labels/:id
- DELETE /labels/:id

### Comments
- GET    /tasks/:taskId/comments
- POST   /tasks/:taskId/comments
- PATCH  /comments/:id
- DELETE /comments/:id

### Attachments
- POST   /tasks/:taskId/attachments (multipart/form-data)
- DELETE /attachments/:id

### Notifications
- GET   /notifications
- PATCH /notifications/:id/read
- PATCH /notifications/read-all

---

## 5. WebSocket Events (Socket.io)

### Client → Server (emit)
- `join:project` — { projectId } — project room ga qo'shilish
- `leave:project` — { projectId }
- `join:organization` — { organizationId }

### Server → Client (emit)
- `task:created` — { task } — yangi task yaratildi
- `task:updated` — { taskId, changes } — task o'zgardi
- `task:deleted` — { taskId }
- `task:status` — { taskId, status, updatedBy }
- `subtask:updated` — { subtask }
- `comment:created` — { comment }
- `notification:new` — { notification }

---

## 6. Permissions (RBAC)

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

---

## 7. Frontend Pages

| Path | Page |
|------|------|
| /login | Login |
| /dashboard | Stats + recent tasks |
| /projects | Projects list |
| /projects/:id | Kanban board (Task cards by status column) |
| /projects/:id/tasks/:taskId | Task detail (subtasks, comments, attachments) |
| /users | User management |
| /roles | Role management + permissions editor |
| /labels | Label management |
| /notifications | Notification center |
| /settings | Organization settings |

---

## 8. Docker Setup

### Development
- `docker-compose.dev.yml` — PostgreSQL + NestJS (hot reload) + React (Vite HMR)

### Production
- `docker-compose.yml` — PostgreSQL + NestJS + React (nginx static) + nginx reverse proxy

---

## 9. Key Decisions

1. **Permissions as String[]** — manager loyihasidagi pattern, flexible va query-friendly
2. **Socket.io rooms** — project-based rooms, faqat kerakli userlarga emit
3. **JWT access (15min) + refresh (7day)** — cookie-based refresh token
4. **Multer local storage** — `/uploads` folder, production da CDN ga ko'chirish oson
5. **ActivityLog** — har bir muhim action log qilinadi (kim, nima, qachon)
6. **task.order** — drag-and-drop sorting uchun
