export type UserRole = 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'VIEWER' | 'CUSTOM';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  allowedMenus: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}
