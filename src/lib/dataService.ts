import type { Category, Profile, Task, TaskInput } from '../types';
import { defaultAvatarUrl } from './assets';
import { isSupabaseConfigured, supabase } from './supabase';

// In-memory Bearer token for local Express/SQLite preview mode (never stored in localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setInMemoryToken(token: string | null): void {
  inMemoryToken = token;
}

export function getInMemoryToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface AuthSessionResult {
  user: { id: string; email: string };
  profile: Profile;
}

export const dataService = {
  isSupabaseMode(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  // ==================== AUTHENTICATION ====================

  async getSession(): Promise<AuthSessionResult | null> {
    if (this.isSupabaseMode() && supabase) {
      const { data: sessionData, error } = await supabase.auth.getSession();
      if (error || !sessionData.session?.user) return null;
      const user = sessionData.session.user;
      const profile = await this.getOrCreateSupabaseProfile(user.id, user.email || '', user.user_metadata);
      return {
        user: { id: user.id, email: user.email || '' },
        profile,
      };
    }

    if (!inMemoryToken) return null;
    try {
      return await apiRequest<AuthSessionResult>('/api/auth/me');
    } catch {
      inMemoryToken = null;
      return null;
    }
  },

  async signUp(email: string, password: string, fullName: string): Promise<AuthSessionResult & { needsEmailConfirmation?: boolean }> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            avatar_url: defaultAvatarUrl,
          },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Account created, please check your email to confirm.');
      if (!data.session) {
        return {
          user: { id: data.user.id, email: data.user.email || email },
          profile: {
            id: data.user.id,
            email: data.user.email || email,
            full_name: fullName,
            avatar_url: defaultAvatarUrl,
            default_priority: 'medium',
            notifications_enabled: true,
            deadline_alerts: true,
            theme_preference: 'system',
          },
          needsEmailConfirmation: true,
        };
      }
      const profile = await this.getOrCreateSupabaseProfile(data.user.id, data.user.email || email, data.user.user_metadata);
      return {
        user: { id: data.user.id, email: data.user.email || email },
        profile,
      };
    }

    const res = await apiRequest<{ token: string; user: { id: string; email: string }; profile: Profile }>(
      '/api/auth/signup',
      {
        method: 'POST',
        body: JSON.stringify({ email, password, full_name: fullName }),
      }
    );
    inMemoryToken = res.token;
    return { user: res.user, profile: res.profile };
  },

  async signIn(email: string, password: string): Promise<AuthSessionResult> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Unable to sign in.');
      const profile = await this.getOrCreateSupabaseProfile(data.user.id, data.user.email || email, data.user.user_metadata);
      return {
        user: { id: data.user.id, email: data.user.email || email },
        profile,
      };
    }

    const res = await apiRequest<{ token: string; user: { id: string; email: string }; profile: Profile }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    inMemoryToken = res.token;
    return { user: res.user, profile: res.profile };
  },

  async signOut(): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
      return;
    }

    try {
      if (inMemoryToken) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } finally {
      inMemoryToken = null;
    }
  },

  async requestPasswordReset(email: string): Promise<{ message: string; previewResetCode?: string }> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${window.location.pathname}?reset=true`,
      });
      if (error) throw new Error(error.message);
      return {
        message: 'Password reset instructions have been sent to your email address.',
      };
    }

    return apiRequest<{ message: string; previewResetCode?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async completeLocalPasswordReset(email: string, code: string, newPassword: string): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return;
    }

    await apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return;
    }

    await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // ==================== PROFILE ====================

  async getOrCreateSupabaseProfile(
    userId: string,
    email: string,
    metadata?: Record<string, unknown>
  ): Promise<Profile> {
    if (!supabase) throw new Error('Supabase client not initialized');
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (data) {
      return {
        ...data,
        email,
      } as Profile;
    }

    const fallbackName =
      (typeof metadata?.full_name === 'string' && metadata.full_name) || email.split('@')[0];
    const newProfile = {
      id: userId,
      full_name: fallbackName,
      avatar_url: defaultAvatarUrl,
      default_priority: 'medium',
      notifications_enabled: true,
      deadline_alerts: true,
      theme_preference: 'system',
    };

    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert(newProfile)
      .select()
      .single();

    if (insertError) throw new Error(insertError.message);
    return { ...inserted, email } as Profile;
  },

  async updateProfile(userId: string, email: string, updates: Partial<Profile>): Promise<Profile> {
    if (this.isSupabaseMode() && supabase) {
      const { email: _ignored, id: _ignoredId, ...payload } = updates;
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...data, email } as Profile;
    }

    return apiRequest<Profile>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  // ==================== CATEGORIES ====================

  async fetchCategories(userId: string): Promise<Category[]> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);

      if (!data || data.length === 0) {
        const defaults = [
          { user_id: userId, name: 'Work', color: '#6C63FF' },
          { user_id: userId, name: 'Personal', color: '#25B47E' },
          { user_id: userId, name: 'Study', color: '#F2A541' },
          { user_id: userId, name: 'Fitness', color: '#E45B64' },
          { user_id: userId, name: 'Shopping', color: '#3B82F6' },
        ];
        const { data: seeded, error: seedError } = await supabase
          .from('categories')
          .upsert(defaults, { onConflict: 'user_id,name', ignoreDuplicates: true })
          .select();
        if (!seedError && seeded && seeded.length > 0) {
          return seeded as Category[];
        }
      }

      return (data || []) as Category[];
    }

    return apiRequest<Category[]>('/api/categories');
  },

  async createCategory(userId: string, name: string, color: string): Promise<Category> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase
        .from('categories')
        .insert({ user_id: userId, name, color })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Category;
    }

    return apiRequest<Category>('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    });
  },

  async deleteCategory(userId: string, categoryId: string): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', categoryId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    await apiRequest(`/api/categories/${encodeURIComponent(categoryId)}`, {
      method: 'DELETE',
    });
  },

  // ==================== TASKS ====================

  async fetchTasks(userId: string): Promise<Task[]> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('position', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []) as Task[];
    }

    return apiRequest<Task[]>('/api/tasks');
  },

  async createTask(userId: string, input: TaskInput): Promise<Task> {
    if (this.isSupabaseMode() && supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          user_id: userId,
          title: input.title,
          description: input.description || '',
          due_date: input.due_date || null,
          due_time: input.due_time || null,
          priority: input.priority,
          category: input.category || 'Personal',
          is_completed: Boolean(input.is_completed),
          completed_at: input.is_completed ? new Date().toISOString() : null,
          is_important: Boolean(input.is_important),
          reminder_at: input.reminder_at || null,
          recurrence: input.recurrence || 'none',
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Task;
    }

    return apiRequest<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateTask(userId: string, taskId: string, updates: Partial<Task>): Promise<Task> {
    if (this.isSupabaseMode() && supabase) {
      const payload: Record<string, unknown> = { ...updates };
      delete payload.id;
      delete payload.user_id;
      if (typeof updates.is_completed === 'boolean') {
        payload.completed_at = updates.is_completed ? new Date().toISOString() : null;
      }
      const { data, error } = await supabase
        .from('tasks')
        .update(payload)
        .eq('id', taskId)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Task;
    }

    return apiRequest<Task>(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async deleteTask(userId: string, taskId: string): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
    });
  },

  async bulkAction(
    userId: string,
    ids: string[],
    action: 'complete' | 'uncomplete' | 'delete'
  ): Promise<Task[]> {
    if (this.isSupabaseMode() && supabase) {
      if (action === 'delete') {
        const { error } = await supabase
          .from('tasks')
          .delete()
          .eq('user_id', userId)
          .in('id', ids);
        if (error) throw new Error(error.message);
      } else {
        const isCompleted = action === 'complete';
        const { error } = await supabase
          .from('tasks')
          .update({
            is_completed: isCompleted,
            completed_at: isCompleted ? new Date().toISOString() : null,
          })
          .eq('user_id', userId)
          .in('id', ids);
        if (error) throw new Error(error.message);
      }
      return this.fetchTasks(userId);
    }

    return apiRequest<Task[]>('/api/tasks/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, action }),
    });
  },

  async reorderTasks(userId: string, orderedIds: string[]): Promise<void> {
    if (this.isSupabaseMode() && supabase) {
      await Promise.all(
        orderedIds.map((id, index) =>
          supabase!
            .from('tasks')
            .update({ position: index })
            .eq('id', id)
            .eq('user_id', userId)
        )
      );
      return;
    }

    await apiRequest('/api/tasks/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    });
  },

  subscribeToRealtime(userId: string, onTasksChanged: () => void, onCategoriesChanged: () => void): () => void {
    if (!this.isSupabaseMode() || !supabase) {
      return () => {};
    }

    const channel = supabase
      .channel(`taskflow-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
        () => onTasksChanged()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories', filter: `user_id=eq.${userId}` },
        () => onCategoriesChanged()
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  },
};
