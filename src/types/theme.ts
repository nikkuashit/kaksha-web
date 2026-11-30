export type UserRole =
  | 'parent'
  | 'teacher'
  | 'admin'
  | 'driver'
  | 'student'
  | 'principal'
  | 'accountant'
  | 'staff';

export interface RoleTheme {
  accent: string;
  name: string;
}

export const roleThemes: Record<UserRole, RoleTheme> = {
  parent: { accent: '#0ea5e9', name: 'Peace Blue' },
  teacher: { accent: '#2563eb', name: 'Classic Blue' },
  admin: { accent: '#475569', name: 'Efficient Slate' },
  driver: { accent: '#ea580c', name: 'Safety Orange' },
  student: { accent: '#0d9488', name: 'Vibrant Teal' },
  principal: { accent: '#1a365d', name: 'Deep Navy' },
  accountant: { accent: '#059669', name: 'Financial Green' },
  staff: { accent: '#64748b', name: 'Dependable Gray' },
};

export type SyncState = 'synced' | 'syncing' | 'offline';

export interface SyncStatus {
  state: SyncState;
  message: string;
}
