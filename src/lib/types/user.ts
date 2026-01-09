// src/lib/types/user.ts
export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  role: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}