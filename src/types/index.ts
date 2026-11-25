export type Priority = 'low' | 'medium' | 'high';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type ThemeMode = 'light' | 'dark' | 'system';

export type NavView =
  | 'dashboard'
  | 'tasks'
  | 'today'
  | 'upcoming'
  | 'calendar'
  | 'analytics'
  | 'completed'
  | 'important'
  | 'categories'
  | 'settings';

export type TaskFilter =
  | 'all'
  | 'pending'
  | 'completed'
  | 'overdue'
  | 'high'
  | 'medium'
  | 'low';

export type TaskSort = 'manual' | 'newest' | 'oldest' | 'due_date' | 'priority';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  default_priority: Priority;
  notifications_enabled: boolean;
  deadline_alerts: boolean;
  theme_preference: ThemeMode;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at?: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  category: string;
  is_completed: boolean;
  completed_at: string | null;
  is_important: boolean;
  reminder_at: string | null;
  recurrence: Recurrence;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  due_date?: string | null;
  due_time?: string | null;
  priority: Priority;
  category: string;
  is_completed?: boolean;
  is_important?: boolean;
  reminder_at?: string | null;
  recurrence?: Recurrence;
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'created' | 'updated' | 'completed' | 'deleted' | 'deadline';
  read: boolean;
}
