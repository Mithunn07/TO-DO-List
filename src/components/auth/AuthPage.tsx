import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { dataService } from '../../lib/dataService';
import { Button } from '../ui/Button';
import { SupabaseGuideModal } from '../SupabaseGuideModal';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

export function AuthPage() {
  const { signIn, signUp, isSupabaseMode } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { pushToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('reset=true')) {
      return 'reset';
    }
    return 'login';
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewResetHint, setPreviewResetHint] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    if (mode === 'login' && !password) {
      setError('Please enter your password.');
      return;
    }

    if (mode === 'reset') {
      if (password.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (!isSupabaseMode && !resetCode.trim()) {
        setError('Please enter the 6-digit reset code.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(trimmedEmail, password);
        pushToast({ title: 'Welcome back', message: 'Signed in to TASKFLOW.', variant: 'success' });
      } else if (mode === 'signup') {
        const res = await signUp(trimmedEmail, password, fullName.trim());
        if (res.needsEmailConfirmation) {
          setInfoMessage('Account created. Check your inbox to confirm your email before signing in.');
          setMode('login');
        } else {
          pushToast({
            title: 'Workspace ready',
            message: 'Your TASKFLOW account has been created.',
            variant: 'success',
          });
        }
      } else if (mode === 'forgot') {
        const res = await dataService.requestPasswordReset(trimmedEmail);
        setInfoMessage(res.message);
        if (res.previewResetCode) {
          setPreviewResetHint(res.previewResetCode);
          setResetCode(res.previewResetCode);
          setMode('reset');
        }
      } else if (mode === 'reset') {
        await dataService.completeLocalPasswordReset(trimmedEmail, resetCode.trim(), password);
        setInfoMessage('Password updated successfully. You can now sign in.');
        setPreviewResetHint(null);
        setPassword('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#111318] flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
      {/* Top minimal bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#6C63FF] dark:bg-[#9385FF] flex items-center justify-center text-white dark:text-[#111318]">
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.4">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-base font-bold tracking-tight text-[#17191F] dark:text-[#F4F5F7]">
            TASKFLOW
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setGuideOpen(true)}>
            <Database className="h-3.5 w-3.5" />
            {isSupabaseMode ? 'Supabase Connected' : 'Supabase Setup'}
          </Button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="h-9 w-9 rounded-lg border border-[#E9EBF0] dark:border-[#272B36] bg-white dark:bg-[#1B1E25] flex items-center justify-center text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Auth Layout */}
      <main className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left editorial product summary */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-[#6C63FF] dark:text-[#9385FF]">
              Focused Task Workspace
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17191F] dark:text-[#F4F5F7] text-balance leading-[1.15]">
              Clarity for every task, deadline, and week ahead.
            </h1>
            <p className="text-sm sm:text-base text-[#858B98] dark:text-[#9298A5] leading-relaxed max-w-md">
              Plan daily priorities, visualize schedules on monthly and weekly calendars, and track real completion momentum in one calm workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[
              {
                title: 'Today & Upcoming Views',
                desc: 'Automatic daily progress tracking and timeline-grouped deadlines.',
              },
              {
                title: 'Calendar Scheduling',
                desc: 'Month, week, and day views with direct date-level task creation.',
              },
              {
                title: 'Real Analytics',
                desc: 'Completion streaks, priority breakdown, and category insights.',
              },
              {
                title: 'Row-Level Isolation',
                desc: 'Authenticated per-user workspace backed by PostgreSQL RLS or local SQLite.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36]"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                  <CheckCircle2 className="h-4 w-4 text-[#25B47E] shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="mt-1.5 text-xs text-[#858B98] dark:text-[#9298A5] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto"
        >
          <div className="rounded-2xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] shadow-sm p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[#17191F] dark:text-[#F4F5F7]">
                {mode === 'login' && 'Sign in to TASKFLOW'}
                {mode === 'signup' && 'Create your workspace'}
                {mode === 'forgot' && 'Reset your password'}
                {mode === 'reset' && 'Set a new password'}
              </h2>
              <p className="mt-1 text-xs text-[#858B98] dark:text-[#9298A5]">
                {mode === 'login' && 'Enter your credentials to access your tasks and analytics.'}
                {mode === 'signup' && 'Start organizing your tasks with custom categories and schedules.'}
                {mode === 'forgot' && 'Enter your account email to receive password reset instructions.'}
                {mode === 'reset' && 'Choose a strong password for your TASKFLOW account.'}
              </p>
            </div>

            {/* Mode switcher for login / signup */}
            {(mode === 'login' || mode === 'signup') && (
              <div className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-lg bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-[#1B1E25] text-[#17191F] dark:text-[#F4F5F7] shadow-xs'
                      : 'text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-[#1B1E25] text-[#17191F] dark:text-[#F4F5F7] shadow-xs'
                      : 'text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-[#E45B64]/30 bg-[#E45B64]/10 px-3.5 py-2.5 text-xs text-[#E45B64] space-y-1.5"
              >
                <p>{error}</p>
                {(error.includes('schema cache') || error.includes('does not exist')) && (
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    className="font-semibold underline cursor-pointer"
                  >
                    Open SQL Migration Script →
                  </button>
                )}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 rounded-lg border border-[#25B47E]/30 bg-[#25B47E]/10 px-3.5 py-2.5 text-xs text-[#25B47E]">
                <p>{infoMessage}</p>
                {previewResetHint && (
                  <p className="mt-1 font-mono-tabular font-medium">
                    Preview Reset Code: {previewResetHint}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-[#858B98] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      autoComplete="name"
                      className="w-full h-10 pl-9 pr-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#858B98] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
                  />
                </div>
              </div>

              {mode === 'reset' && !isSupabaseMode && (
                <div>
                  <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
                    6-Digit Reset Code
                  </label>
                  <input
                    type="text"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="w-full h-10 px-3 rounded-lg text-sm font-mono-tabular bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
                  />
                </div>
              )}

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7]">
                      {mode === 'reset' ? 'New Password' : 'Password'}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs text-[#6C63FF] dark:text-[#9385FF] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#858B98] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className="w-full h-10 pl-9 pr-10 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#858B98] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="w-full h-10 pl-9 pr-3 rounded-lg text-sm bg-[#F7F8FA] dark:bg-[#111318] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF]"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" loading={submitting} className="w-full" size="lg">
                <span>
                  {mode === 'login' && 'Sign In'}
                  {mode === 'signup' && 'Create Workspace'}
                  {mode === 'forgot' && 'Send Reset Instructions'}
                  {mode === 'reset' && 'Update Password'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            {(mode === 'forgot' || mode === 'reset') && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
                >
                  Back to sign in
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#858B98] dark:text-[#9298A5]">
        <span>TASKFLOW Productivity Workspace</span>
        <span>
          {isSupabaseMode
            ? 'Connected to Supabase PostgreSQL & Row Level Security'
            : 'Running in local server persistence mode — connect Supabase anytime'}
        </span>
      </footer>

      <SupabaseGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        isSupabaseMode={isSupabaseMode}
      />
    </div>
  );
}
