import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

dotenv.config({ override: true });

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ensure workspace directory exists for persistent SQLite storage
const WORKSPACE_DIR = path.resolve(process.cwd(), 'workspace');
if (!fs.existsSync(WORKSPACE_DIR)) {
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}
const DB_PATH = path.join(WORKSPACE_DIR, 'taskflow.db');
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables mirroring Supabase schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    reset_token TEXT,
    reset_expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    default_priority TEXT NOT NULL DEFAULT 'medium',
    notifications_enabled INTEGER NOT NULL DEFAULT 1,
    deadline_alerts INTEGER NOT NULL DEFAULT 1,
    theme_preference TEXT NOT NULL DEFAULT 'system',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#6C63FF',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, name)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    due_date TEXT,
    due_time TEXT,
    priority TEXT NOT NULL DEFAULT 'medium',
    category TEXT NOT NULL DEFAULT 'Personal',
    is_completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    is_important INTEGER NOT NULL DEFAULT 0,
    reminder_at TEXT,
    recurrence TEXT NOT NULL DEFAULT 'none',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_user_due_date ON tasks(user_id, due_date);
  CREATE INDEX IF NOT EXISTS idx_tasks_user_completed ON tasks(user_id, is_completed);
  CREATE INDEX IF NOT EXISTS idx_tasks_user_important ON tasks(user_id, is_important);
  CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);
`);

const DEFAULT_CATEGORIES: Array<{ name: string; color: string }> = [
  { name: 'Work', color: '#6C63FF' },
  { name: 'Personal', color: '#25B47E' },
  { name: 'Study', color: '#F2A541' },
  { name: 'Fitness', color: '#E45B64' },
  { name: 'Shopping', color: '#3B82F6' },
];

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return resolve(false);
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      const keyBuf = Buffer.from(keyHex, 'hex');
      if (keyBuf.length !== derivedKey.length) return resolve(false);
      resolve(crypto.timingSafeEqual(keyBuf, derivedKey));
    });
  });
}

function isValidAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);
const VALID_RECURRENCES = new Set(['none', 'daily', 'weekly', 'monthly']);
const VALID_THEMES = new Set(['light', 'dark', 'system']);

interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

function serializeTask(row: Record<string, unknown>) {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description ?? '',
    due_date: row.due_date ?? null,
    due_time: row.due_time ?? null,
    priority: row.priority,
    category: row.category,
    is_completed: Boolean(row.is_completed),
    completed_at: row.completed_at ?? null,
    is_important: Boolean(row.is_important),
    reminder_at: row.reminder_at ?? null,
    recurrence: row.recurrence ?? 'none',
    position: Number(row.position ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function serializeProfile(row: Record<string, unknown>, email: string) {
  return {
    id: row.id,
    email,
    full_name: row.full_name ?? '',
    avatar_url: row.avatar_url ?? null,
    default_priority: row.default_priority ?? 'medium',
    notifications_enabled: Boolean(row.notifications_enabled),
    deadline_alerts: Boolean(row.deadline_alerts),
    theme_preference: row.theme_preference ?? 'system',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  const session = db
    .prepare(
      `SELECT s.user_id, s.expires_at, u.email
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as { user_id: string; expires_at: string; email: string } | undefined;

  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  req.userId = session.user_id;
  req.userEmail = session.email;
  next();
}

function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return token;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Security headers (iframe-compatible)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'local-sqlite' });
});

// ==================== AUTH ROUTES ====================

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName =
      typeof req.body?.full_name === 'string' ? req.body.full_name.trim().slice(0, 80) : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const displayName = fullName || email.split('@')[0];

    db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
      userId,
      email,
      passwordHash,
      now
    );

    db.prepare(
      `INSERT INTO profiles (id, full_name, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(userId, displayName, '/src/assets/images/avatar_default_profile_1795510213935.jpg', now, now);

    const insertCat = db.prepare(
      'INSERT INTO categories (id, user_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const cat of DEFAULT_CATEGORIES) {
      insertCat.run(crypto.randomUUID(), userId, cat.name, cat.color, now);
    }

    const token = createSessionForUser(userId);
    const profileRow = db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId) as Record<
      string,
      unknown
    >;

    res.status(201).json({
      token,
      user: { id: userId, email },
      profile: serializeProfile(profileRow, email),
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Unable to create account. Please try again.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db
      .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
      .get(email) as { id: string; email: string; password_hash: string } | undefined;

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = createSessionForUser(user.id);
    const profileRow = db.prepare('SELECT * FROM profiles WHERE id = ?').get(user.id) as Record<
      string,
      unknown
    >;

    res.json({
      token,
      user: { id: user.id, email: user.email },
      profile: serializeProfile(profileRow, user.email),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in. Please try again.' });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const token = req.headers.authorization?.slice(7).trim();
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const profileRow = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.userId!) as
    | Record<string, unknown>
    | undefined;
  if (!profileRow) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({
    user: { id: req.userId, email: req.userEmail },
    profile: serializeProfile(profileRow, req.userEmail!),
  });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email) {
    res.status(400).json({ error: 'Email address is required.' });
    return;
  }

  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as
    | { id: string }
    | undefined;

  if (!user) {
    // Return uniform response without leaking account existence
    res.json({
      ok: true,
      message: 'If an account matches that email, a password reset code has been prepared.',
    });
    return;
  }

  const resetCode = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  db.prepare('UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?').run(
    resetCode,
    expiresAt,
    user.id
  );

  res.json({
    ok: true,
    message: 'Reset code generated for local workspace preview.',
    previewResetCode: resetCode,
  });
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!email || !code || newPassword.length < 6) {
      res.status(400).json({
        error: 'Valid email, 6-digit reset code, and password (6+ characters) are required.',
      });
      return;
    }

    const user = db
      .prepare('SELECT id, reset_token, reset_expires_at FROM users WHERE email = ?')
      .get(email) as { id: string; reset_token: string | null; reset_expires_at: string | null } | undefined;

    if (
      !user ||
      !user.reset_token ||
      !user.reset_expires_at ||
      user.reset_token !== code ||
      new Date(user.reset_expires_at).getTime() < Date.now()
    ) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    const newHash = await hashPassword(newPassword);
    db.prepare(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL WHERE id = ?'
    ).run(newHash, user.id);

    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    const user = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(req.userId!) as { id: string; password_hash: string } | undefined;

    if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Unable to update password.' });
  }
});

// ==================== PROFILE ROUTES ====================

app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.userId!) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json(serializeProfile(row, req.userEmail!));
});

app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.userId!) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const fullName =
    typeof req.body?.full_name === 'string'
      ? req.body.full_name.trim().slice(0, 80)
      : (existing.full_name as string);

  const avatarUrl =
    req.body?.avatar_url !== undefined ? req.body.avatar_url : (existing.avatar_url as string | null);

  if (!isValidAvatarUrl(avatarUrl)) {
    res.status(400).json({ error: 'Avatar URL must use http(s) or a valid built-in asset.' });
    return;
  }

  const defaultPriority =
    typeof req.body?.default_priority === 'string' && VALID_PRIORITIES.has(req.body.default_priority)
      ? req.body.default_priority
      : (existing.default_priority as string);

  const themePreference =
    typeof req.body?.theme_preference === 'string' && VALID_THEMES.has(req.body.theme_preference)
      ? req.body.theme_preference
      : (existing.theme_preference as string);

  const notificationsEnabled =
    typeof req.body?.notifications_enabled === 'boolean'
      ? Number(req.body.notifications_enabled)
      : Number(existing.notifications_enabled);

  const deadlineAlerts =
    typeof req.body?.deadline_alerts === 'boolean'
      ? Number(req.body.deadline_alerts)
      : Number(existing.deadline_alerts);

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE profiles
     SET full_name = ?, avatar_url = ?, default_priority = ?, notifications_enabled = ?, deadline_alerts = ?, theme_preference = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    fullName,
    avatarUrl || null,
    defaultPriority,
    notificationsEnabled,
    deadlineAlerts,
    themePreference,
    now,
    req.userId!
  );

  const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.userId!) as Record<
    string,
    unknown
  >;
  res.json(serializeProfile(updated, req.userEmail!));
});

// ==================== CATEGORIES ROUTES ====================

app.get('/api/categories', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY created_at ASC')
    .all(req.userId!) as Array<Record<string, unknown>>;
  res.json(rows);
});

app.post('/api/categories', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 40) : '';
  const color =
    typeof req.body?.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.color)
      ? req.body.color
      : '#6C63FF';

  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM categories WHERE user_id = ? AND lower(name) = lower(?)')
    .get(req.userId!, name);
  if (existing) {
    res.status(409).json({ error: 'A category with this name already exists.' });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO categories (id, user_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, req.userId!, name, color, now);

  const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.status(201).json(created);
});

app.delete('/api/categories/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const category = db
    .prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId!) as { id: string; name: string } | undefined;

  if (!category) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
  res.json({ ok: true });
});

// ==================== TASKS ROUTES ====================

app.get('/api/tasks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY position ASC, created_at DESC')
    .all(req.userId!) as Array<Record<string, unknown>>;
  res.json(rows.map(serializeTask));
});

app.post('/api/tasks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
  if (!title) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }

  const description =
    typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 2000) : '';
  const dueDate =
    typeof req.body?.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.due_date)
      ? req.body.due_date
      : null;
  const dueTime =
    typeof req.body?.due_time === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(req.body.due_time)
      ? req.body.due_time
      : null;
  const priority =
    typeof req.body?.priority === 'string' && VALID_PRIORITIES.has(req.body.priority)
      ? req.body.priority
      : 'medium';
  const category =
    typeof req.body?.category === 'string' && req.body.category.trim()
      ? req.body.category.trim().slice(0, 40)
      : 'Personal';
  const isCompleted = Boolean(req.body?.is_completed);
  const isImportant = Boolean(req.body?.is_important);
  const reminderAt =
    typeof req.body?.reminder_at === 'string' && req.body.reminder_at.trim()
      ? req.body.reminder_at.trim()
      : null;
  const recurrence =
    typeof req.body?.recurrence === 'string' && VALID_RECURRENCES.has(req.body.recurrence)
      ? req.body.recurrence
      : 'none';

  const maxPosRow = db
    .prepare('SELECT COALESCE(MAX(position), -1) as max_pos FROM tasks WHERE user_id = ?')
    .get(req.userId!) as { max_pos: number };
  const position = Number(maxPosRow?.max_pos ?? -1) + 1;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const completedAt = isCompleted ? now : null;

  db.prepare(
    `INSERT INTO tasks (
      id, user_id, title, description, due_date, due_time, priority, category,
      is_completed, completed_at, is_important, reminder_at, recurrence, position, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.userId!,
    title,
    description,
    dueDate,
    dueTime,
    priority,
    category,
    Number(isCompleted),
    completedAt,
    Number(isImportant),
    reminderAt,
    recurrence,
    position,
    now,
    now
  );

  const created = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json(serializeTask(created));
});

app.patch('/api/tasks/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const existing = db
    .prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId!) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const title =
    typeof req.body?.title === 'string'
      ? req.body.title.trim().slice(0, 200)
      : (existing.title as string);
  if (!title) {
    res.status(400).json({ error: 'Task title cannot be empty.' });
    return;
  }

  const description =
    typeof req.body?.description === 'string'
      ? req.body.description.trim().slice(0, 2000)
      : (existing.description as string);

  const dueDate =
    req.body?.due_date !== undefined
      ? typeof req.body.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.due_date)
        ? req.body.due_date
        : null
      : (existing.due_date as string | null);

  const dueTime =
    req.body?.due_time !== undefined
      ? typeof req.body.due_time === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(req.body.due_time)
        ? req.body.due_time
        : null
      : (existing.due_time as string | null);

  const priority =
    typeof req.body?.priority === 'string' && VALID_PRIORITIES.has(req.body.priority)
      ? req.body.priority
      : (existing.priority as string);

  const category =
    typeof req.body?.category === 'string' && req.body.category.trim()
      ? req.body.category.trim().slice(0, 40)
      : (existing.category as string);

  const isCompleted =
    typeof req.body?.is_completed === 'boolean'
      ? req.body.is_completed
      : Boolean(existing.is_completed);

  const wasCompleted = Boolean(existing.is_completed);
  const now = new Date().toISOString();
  let completedAt = existing.completed_at as string | null;
  if (isCompleted && !wasCompleted) {
    completedAt = now;
  } else if (!isCompleted) {
    completedAt = null;
  }

  const isImportant =
    typeof req.body?.is_important === 'boolean'
      ? req.body.is_important
      : Boolean(existing.is_important);

  const reminderAt =
    req.body?.reminder_at !== undefined
      ? typeof req.body.reminder_at === 'string' && req.body.reminder_at.trim()
        ? req.body.reminder_at.trim()
        : null
      : (existing.reminder_at as string | null);

  const recurrence =
    typeof req.body?.recurrence === 'string' && VALID_RECURRENCES.has(req.body.recurrence)
      ? req.body.recurrence
      : (existing.recurrence as string);

  const position =
    typeof req.body?.position === 'number' && Number.isFinite(req.body.position)
      ? Math.round(req.body.position)
      : Number(existing.position ?? 0);

  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, due_date = ?, due_time = ?, priority = ?, category = ?,
         is_completed = ?, completed_at = ?, is_important = ?, reminder_at = ?, recurrence = ?, position = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    title,
    description,
    dueDate,
    dueTime,
    priority,
    category,
    Number(isCompleted),
    completedAt,
    Number(isImportant),
    reminderAt,
    recurrence,
    position,
    now,
    req.params.id,
    req.userId!
  );

  const updated = db
    .prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId!) as Record<string, unknown>;
  res.json(serializeTask(updated));
});

app.delete('/api/tasks/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const result = db
    .prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId!);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/tasks/bulk', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const action = req.body?.action;
  const ids = Array.isArray(req.body?.ids)
    ? req.body.ids.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
    : [];

  if (ids.length === 0) {
    res.status(400).json({ error: 'No tasks selected.' });
    return;
  }

  const now = new Date().toISOString();
  const placeholders = ids.map(() => '?').join(',');

  if (action === 'complete') {
    db.prepare(
      `UPDATE tasks SET is_completed = 1, completed_at = COALESCE(completed_at, ?), updated_at = ?
       WHERE user_id = ? AND id IN (${placeholders})`
    ).run(now, now, req.userId!, ...ids);
  } else if (action === 'uncomplete') {
    db.prepare(
      `UPDATE tasks SET is_completed = 0, completed_at = NULL, updated_at = ?
       WHERE user_id = ? AND id IN (${placeholders})`
    ).run(now, req.userId!, ...ids);
  } else if (action === 'delete') {
    db.prepare(`DELETE FROM tasks WHERE user_id = ? AND id IN (${placeholders})`).run(
      req.userId!,
      ...ids
    );
  } else {
    res.status(400).json({ error: 'Invalid bulk action.' });
    return;
  }

  const rows = db
    .prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY position ASC, created_at DESC')
    .all(req.userId!) as Array<Record<string, unknown>>;
  res.json(rows.map(serializeTask));
});

app.post('/api/tasks/reorder', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const orderedIds = Array.isArray(req.body?.orderedIds)
    ? req.body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
    : [];

  const updateStmt = db.prepare(
    'UPDATE tasks SET position = ?, updated_at = ? WHERE id = ? AND user_id = ?'
  );
  const now = new Date().toISOString();
  orderedIds.forEach((id: string, index: number) => {
    updateStmt.run(index, now, id, req.userId!);
  });

  res.json({ ok: true });
});

// ==================== VITE / STATIC SERVING ====================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TASKFLOW server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TASKFLOW server:', err);
  process.exit(1);
});
