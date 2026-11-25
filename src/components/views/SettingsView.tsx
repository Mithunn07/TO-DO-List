import React, { useState } from 'react';
import { Bell, Database, KeyRound, LogOut, Monitor, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { dataService } from '../../lib/dataService';
import { defaultAvatarUrl } from '../../lib/assets';
import type { Priority, ThemeMode } from '../../types';
import { Button } from '../ui/Button';
import { SupabaseGuideModal } from '../SupabaseGuideModal';

export function SettingsView() {
  const { profile, user, isSupabaseMode, updateProfile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { pushToast, browserPermission, requestBrowserPermission } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [defaultPriority, setDefaultPriority] = useState<Priority>(
    profile?.default_priority || 'medium'
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notifications_enabled ?? true
  );
  const [deadlineAlerts, setDeadlineAlerts] = useState(profile?.deadline_alerts ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: fullName.trim() || user?.email?.split('@')[0] || 'User',
        avatar_url: avatarUrl.trim() || null,
        default_priority: defaultPriority,
        notifications_enabled: notificationsEnabled,
        deadline_alerts: deadlineAlerts,
        theme_preference: theme,
      });
      pushToast({ title: 'Settings saved', message: 'Profile and preferences updated.', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Failed to save settings',
        message: err instanceof Error ? err.message : 'Please check your input.',
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (next: ThemeMode) => {
    setTheme(next);
    try {
      await updateProfile({ theme_preference: next });
    } catch {
      // local theme still applied
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;
    if (newPassword.length < 6) {
      pushToast({
        title: 'Invalid password',
        message: 'New password must be at least 6 characters.',
        variant: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        title: 'Mismatch',
        message: 'New password and confirmation do not match.',
        variant: 'error',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await dataService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      pushToast({ title: 'Password updated', message: 'Your password has been changed.', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Password update failed',
        message: err instanceof Error ? err.message : 'Unable to change password.',
        variant: 'error',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestBrowserNotif = async () => {
    const perm = await requestBrowserPermission();
    if (perm === 'granted') {
      pushToast({
        title: 'Browser notifications enabled',
        message: 'You will receive alerts for approaching task deadlines.',
        variant: 'success',
      });
    } else if (perm === 'denied') {
      pushToast({
        title: 'Permission blocked',
        message: 'Enable notifications in your browser site settings if desired.',
        variant: 'warning',
      });
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">Settings</h2>
        <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
          Manage your profile, appearance, notification preferences, and account security.
        </p>
      </div>

      {/* Profile & Preferences Form */}
      <form
        onSubmit={handleSaveProfile}
        className="p-6 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] space-y-5"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
          <User className="h-4 w-4 text-[#6C63FF] dark:text-[#9385FF]" />
          <span>Profile &amp; Workspace Preferences</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={profile?.email || user?.email || ''}
              disabled
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA]/70 dark:bg-[#111318]/60 border border-[#E9EBF0] dark:border-[#272B36] text-[#858B98] cursor-not-allowed"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Avatar URL
            </label>
            <input
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://... or leave blank"
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            />
            <button
              type="button"
              onClick={() => setAvatarUrl(defaultAvatarUrl)}
              className="mt-1.5 text-[11px] text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
            >
              Use default studio portrait
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Default Task Priority
            </label>
            <select
              value={defaultPriority}
              onChange={(e) => setDefaultPriority(e.target.value as Priority)}
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {/* Notifications */}
        <div className="pt-4 border-t border-[#E9EBF0] dark:border-[#272B36] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#17191F] dark:text-[#F4F5F7]">
            <Bell className="h-3.5 w-3.5 text-[#6C63FF] dark:text-[#9385FF]" />
            <span>Notification Preferences</span>
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm text-[#17191F] dark:text-[#F4F5F7]">In-app toast notifications</p>
              <p className="text-xs text-[#858B98]">
                Show subtle confirmation toasts when tasks are created, completed, or deleted.
              </p>
            </div>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#6C63FF] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm text-[#17191F] dark:text-[#F4F5F7]">Upcoming deadline alerts</p>
              <p className="text-xs text-[#858B98]">
                Surface tasks due today or tomorrow in the Notification Center.
              </p>
            </div>
            <input
              type="checkbox"
              checked={deadlineAlerts}
              onChange={(e) => setDeadlineAlerts(e.target.checked)}
              className="h-4 w-4 accent-[#6C63FF] cursor-pointer"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <p className="text-sm text-[#17191F] dark:text-[#F4F5F7]">Browser notifications</p>
              <p className="text-xs text-[#858B98]">
                Current status:{' '}
                <span className="font-mono-tabular font-medium capitalize">
                  {browserPermission}
                </span>
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={browserPermission === 'granted' || browserPermission === 'unsupported'}
              onClick={handleRequestBrowserNotif}
            >
              {browserPermission === 'granted' ? 'Permission Granted' : 'Enable Browser Alerts'}
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={savingProfile}>
            Save Preferences
          </Button>
        </div>
      </form>

      {/* Theme Selector */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">Appearance</h3>
          <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
            Choose between Light, Dark, or follow your operating system setting.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleThemeSelect(item.id)}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#6C63FF] dark:border-[#9385FF] bg-[#6C63FF]/10 dark:bg-[#9385FF]/15 text-[#6C63FF] dark:text-[#9385FF]'
                    : 'border-[#E9EBF0] dark:border-[#272B36] text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Password Update */}
      <form
        onSubmit={handleChangePassword}
        className="p-6 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
          <KeyRound className="h-4 w-4 text-[#6C63FF] dark:text-[#9385FF]" />
          <span>Change Password</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {!isSupabaseMode && (
            <div>
              <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="secondary" loading={savingPassword}>
            Update Password
          </Button>
        </div>
      </form>

      {/* Backend Connection & Logout */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
            <Database className="h-4 w-4 text-[#6C63FF] dark:text-[#9385FF]" />
            <span>
              {isSupabaseMode ? 'Supabase PostgreSQL Active' : 'Local SQLite Server Active'}
            </span>
          </div>
          <p className="text-xs text-[#858B98] dark:text-[#9298A5]">
            {isSupabaseMode
              ? 'Synced via Supabase Auth, PostgreSQL RLS, and Realtime.'
              : 'View the Supabase SQL migration script and .env setup guide.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="secondary" onClick={() => setGuideOpen(true)}>
            Database Setup
          </Button>
          <Button type="button" variant="danger" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            <span>Log out</span>
          </Button>
        </div>
      </div>

      <SupabaseGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        isSupabaseMode={isSupabaseMode}
      />
    </div>
  );
}
