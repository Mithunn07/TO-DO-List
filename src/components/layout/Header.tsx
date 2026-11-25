import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Menu, Plus, Search, Timer, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDisplayDate, getDynamicGreeting } from '../../lib/dateUtils';
import { Button } from '../ui/Button';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onOpenCreateTask: () => void;
  onOpenPomodoro: () => void;
  pomodoroRunning: boolean;
  pomodoroTimeText: string;
}

export function Header({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenCreateTask,
  onOpenPomodoro,
  pomodoroRunning,
  pomodoroTimeText,
}: HeaderProps) {
  const { profile, user } = useAuth();
  const { notifications, unreadCount, markAllNotificationsRead, clearNotifications } = useToast();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const firstName =
    (profile?.full_name || user?.email?.split('@')[0] || 'there').split(' ')[0];
  const greeting = `${getDynamicGreeting()}, ${firstName} ✨✨`;
  const todayFormatted = formatDisplayDate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut `/` to focus search
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (!isInput && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-[#F7F8FA]/90 dark:bg-[#111318]/90 backdrop-blur-md border-b border-[#E9EBF0] dark:border-[#272B36]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Left: Mobile menu + Greeting + Date */}
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden mt-0.5 p-2 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] cursor-pointer shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#17191F] dark:text-[#F4F5F7] truncate">
                {greeting}
              </h1>
              <span className="text-xs text-[#858B98] dark:text-[#9298A5] whitespace-nowrap">
                {todayFormatted}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#858B98] dark:text-[#9298A5] truncate">
              Here&apos;s what&apos;s happening with your productivity today.
            </p>
          </div>
        </div>

        {/* Right: Search + Pomodoro + Notifications + Add Task */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex-1 md:w-56 lg:w-64">
            <Search className="h-4 w-4 text-[#858B98] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks... (/)"
              aria-label="Search tasks"
              className="w-full h-9 pl-9 pr-8 rounded-lg text-sm bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] text-[#17191F] dark:text-[#F4F5F7] placeholder:text-[#858B98] focus:outline-none focus:border-[#6C63FF] dark:focus:border-[#9385FF] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenPomodoro}
            title="Pomodoro Focus Timer"
            className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              pomodoroRunning
                ? 'bg-[#6C63FF]/10 dark:bg-[#9385FF]/15 border-[#6C63FF]/30 text-[#6C63FF] dark:text-[#9385FF]'
                : 'bg-white dark:bg-[#1B1E25] border-[#E9EBF0] dark:border-[#272B36] text-[#858B98] dark:text-[#9298A5] hover:text-[#17191F] dark:hover:text-[#F4F5F7]'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span className="font-mono-tabular hidden sm:inline">
              {pomodoroRunning ? pomodoroTimeText : 'Focus'}
            </span>
          </button>

          {/* Notification Bell Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next && unreadCount > 0) {
                  markAllNotificationsRead();
                }
              }}
              aria-label="Notifications"
              className="relative h-9 w-9 rounded-lg bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] flex items-center justify-center text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer shrink-0"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-[#E45B64] text-white text-[10px] font-mono-tabular font-semibold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-[#1B1E25] border border-[#E9EBF0] dark:border-[#272B36] shadow-xl overflow-hidden z-40"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#E9EBF0] dark:border-[#272B36]">
                    <span className="text-xs font-semibold text-[#17191F] dark:text-[#F4F5F7]">
                      Notifications
                    </span>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="text-[11px] text-[#858B98] hover:text-[#17191F] dark:hover:text-[#F4F5F7] cursor-pointer"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#E9EBF0] dark:divide-[#272B36]">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-[#858B98] dark:text-[#9298A5]">
                        No notifications yet. Activity and upcoming deadline alerts appear here.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="px-4 py-3 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#17191F] dark:text-[#F4F5F7] truncate">
                              {n.title}
                            </p>
                            <span className="text-[10px] font-mono-tabular text-[#858B98] shrink-0">
                              {new Date(n.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          {n.message && (
                            <p className="text-[11px] text-[#858B98] dark:text-[#9298A5] leading-snug">
                              {n.message}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Button type="button" onClick={onOpenCreateTask} size="sm" className="h-9 px-3.5">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Task</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
