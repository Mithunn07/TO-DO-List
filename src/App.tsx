import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthPage } from './components/auth/AuthPage';
import { TaskflowWorkspace } from './components/TaskflowWorkspace';
import { ToastContainer } from './components/ui/ToastContainer';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { dataService } from './lib/dataService';

function PasswordRecoveryModal() {
  const { passwordRecovery, clearPasswordRecovery } = useAuth();
  const { pushToast } = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await dataService.changePassword('', newPassword);
      pushToast({
        title: 'Password updated',
        message: 'Your new password has been saved.',
        variant: 'success',
      });
      setNewPassword('');
      setConfirmPassword('');
      clearPasswordRecovery();
      if (window.location.search.includes('reset=true')) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={passwordRecovery}
      onClose={clearPasswordRecovery}
      title="Set New Password"
      subtitle="Complete your password reset for TASKFLOW."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#E45B64]/30 bg-[#E45B64]/10 px-3.5 py-2.5 text-xs text-[#E45B64]">
            {error}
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
            placeholder="••••••••"
            className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
            Confirm Password
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full h-10 px-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={clearPasswordRecovery}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Update Password
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function AppRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#111318] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#6C63FF] dark:bg-[#9385FF] flex items-center justify-center text-white dark:text-[#111318]">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.4">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
            Loading TASKFLOW...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {user ? <TaskflowWorkspace /> : <AuthPage />}
      <PasswordRecoveryModal />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
