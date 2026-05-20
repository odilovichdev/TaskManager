export interface User {
  id: string;
  email: string;
  fullName?: string;
  avatar?: string;
  isActive: boolean;
  roleId?: string;
  role: Role;
  organizationId?: string;
  organization?: Organization;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  isDefault: boolean;
  _count?: { users: number };
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo?: string;
}

export type TaskStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE" | "CANCELLED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type ProjectStatus = "ACTIVE" | "ARCHIVED" | "COMPLETED";

export interface Project {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: ProjectStatus;
  members: ProjectMember[];
  _count?: { tasks: number; members: number };
}

export interface ProjectMember {
  id: string;
  userId: string;
  user: Pick<User, "id" | "fullName" | "avatar">;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  deadline?: string;
  order: number;
  projectId: string;
  assignee?: Pick<User, "id" | "fullName" | "avatar">;
  creator: Pick<User, "id" | "fullName">;
  labels?: { label: Label }[];
  _count?: { subtasks: number; comments: number };
}

export interface Subtask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  deadline?: string;
  taskId: string;
  assignee?: Pick<User, "id" | "fullName" | "avatar">;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  author: Pick<User, "id" | "fullName" | "avatar">;
  createdAt: string;
}

export interface Attachment {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  taskId: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  message: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}
