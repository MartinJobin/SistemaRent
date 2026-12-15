export type UserRole = "admin" | "viewer";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  role: UserRole;
  master?: boolean;
  provider?: string;
  createdAt?: string;
}

export interface ApiErrorBody {
  error?: string;
}
